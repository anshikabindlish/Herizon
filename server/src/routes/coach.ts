import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import type { Part } from '@google/genai';
import { generateJson } from '../lib/gemini.js';
import { GapStatus, Activities, gapContext, send, badRequest, asyncRoute } from '../lib/common.js';

export const coach = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 18 * 1024 * 1024 }, // stays under Gemini's 20MB inline-request limit
  fileFilter: (_req, file, cb) => cb(null, /^(audio|video\/webm)/.test(file.mimetype)),
});

/* ---------- POST /api/coach/feedback ---------- */

const FeedbackRequest = z.object({
  text: z.string().trim().max(8000).optional(),
  question: z.string().trim().max(1000).default(''),
  gapStatus: GapStatus,
});

const FeedbackResponse = z.object({
  transcript: z.string(),
  strengths: z.array(z.string().min(1)).length(2),
  tryThis: z.array(z.string().min(1)).length(1),
  confidenceTip: z.string().min(1),
});
type FeedbackResponse = z.infer<typeof FeedbackResponse>;

function mockFeedback(transcript: string, gapStatus: GapStatus): FeedbackResponse {
  const draft = gapStatus === 'onBreak';
  return {
    transcript,
    strengths: [
      draft ? 'You made a start, which is the hardest part of any first draft.' : 'You answered the question directly instead of talking around it.',
      'Your tone comes across as genuine and thoughtful.',
    ],
    tryThis: [
      draft
        ? 'Next time, add one specific example, even a small one from your break, to anchor this early draft.'
        : 'Add one concrete result (a number, an outcome, or a before/after) to make your answer stick.',
    ],
    confidenceTip: draft
      ? "This is an early draft, not a performance. Every version you try now makes the real one easier later."
      : 'Pause for a breath before you start. A calm first sentence sets the tone for everything after it.',
  };
}

coach.post(
  '/feedback',
  upload.single('audio'),
  asyncRoute(async (req, res) => {
    const parsed = FeedbackRequest.safeParse(req.body ?? {});
    if (!parsed.success) return badRequest(res, parsed.error);
    const { text, question, gapStatus } = parsed.data;
    const audio = req.file;
    if (!audio && !text) {
      return res.status(400).json({ error: 'Provide an audio file (multipart field "audio") or "text".' });
    }

    const system = [
      'You are a warm, expert interview coach for women returning to work after a career break.',
      gapContext(gapStatus),
      gapStatus === 'onBreak'
        ? 'Treat this answer as an EARLY DRAFT she is trying out, not an interview. Frame all feedback as "for your next draft".'
        : 'Treat this as interview practice for real upcoming interviews.',
      'Feedback must be kind and SPECIFIC to what she actually said (reference her words). Never harsh, never generic, never criticise the career break itself.',
      'Return JSON: transcript (verbatim transcription of the audio; if text was given, repeat it exactly), strengths (exactly 2 specific things she did well), tryThis (exactly 1 concrete, doable improvement), confidenceTip (1-2 encouraging sentences about delivery or mindset).',
      'If the audio is silent or unintelligible, set transcript to "" and gently suggest re-recording in tryThis.',
    ].join('\n');

    const parts: Part[] = [{ text: `Interview question: ${question || '(not specified)'}` }];
    if (audio) {
      parts.push({ text: 'Her spoken answer (audio):' });
      parts.push({ inlineData: { mimeType: audio.mimetype, data: audio.buffer.toString('base64') } });
    } else {
      parts.push({ text: `Her written answer:\n${text}` });
    }

    const result = await generateJson({
      label: 'coach/feedback',
      system,
      parts,
      schema: FeedbackResponse,
      mock: () => mockFeedback(text ?? '', gapStatus),
    });
    if (!audio && text) result.data.transcript = text; // keep her exact words for text input
    send(res, result);
  }),
);

/* ---------- POST /api/coach/questions ---------- */

const QType = z.enum(['gap', 'behavioral', 'technical']);
const QuestionsRequest = z.object({
  role: z.string().trim().min(1).max(200),
  type: z.preprocess((v) => (v === 'behavioural' ? 'behavioral' : v), QType),
  breakActivities: Activities,
  gapStatus: GapStatus,
});

const Question = z.object({ question: z.string().min(1), starHint: z.string().min(1).optional() });
const questionsResponse = (type: z.infer<typeof QType>) =>
  z.object({
    questions: z
      .array(type === 'behavioral' ? Question.required({ starHint: true }) : Question)
      .length(5),
  });
type QuestionsResponse = { questions: { question: string; starHint?: string }[] };

function mockQuestions(role: string, type: z.infer<typeof QType>, acts: string[]): QuestionsResponse {
  const act = (i: number) => acts[i % Math.max(acts.length, 1)] ?? 'something you managed during your break';
  const bank: Record<typeof type, string[]> = {
    gap: [
      'Can you tell me about your career break?',
      `What have you done to keep your skills current for a ${role} role?`,
      'Why is now the right time for you to return to work?',
      'How has your time away changed the way you approach work?',
      'What support would help you settle back in quickly?',
    ],
    behavioral: [
      'Tell me about a time you had to juggle several competing priorities.',
      'Describe a situation where you had to learn something new quickly.',
      'Tell me about a time you handled a difficult conversation.',
      'Give an example of when you took the lead without being asked.',
      'Describe a time something did not go to plan. What did you do?',
    ],
    technical: [
      `Walk me through how you would approach a typical first project as a ${role}.`,
      `Which tools or methods are most important for a ${role} today, and how have you kept up with them?`,
      `How would you break down an ambiguous problem in a ${role} context?`,
      'Describe a technical decision you made and the trade-offs you weighed.',
      `How do you check the quality of your own work as a ${role}?`,
    ],
  };
  return {
    questions: bank[type].map((question, i) =>
      type === 'behavioral'
        ? {
            question,
            starHint: `Situation/Task: draw on ${act(i)}. Action: what you specifically did. Result: what changed because of you.`,
          }
        : { question },
    ),
  };
}

coach.post(
  '/questions',
  asyncRoute(async (req, res) => {
    const parsed = QuestionsRequest.safeParse(req.body);
    if (!parsed.success) return badRequest(res, parsed.error);
    const { role, type, breakActivities, gapStatus } = parsed.data;

    const typeGuide = {
      gap: 'Questions interviewers commonly ask about a career gap and returning to work.',
      behavioral:
        'Behavioural ("Tell me about a time...") questions. Each MUST include starHint: a short STAR (Situation, Task, Action, Result) nudge suggesting how she could answer using one of HER break activities listed below, using only those activities, never inventing details.',
      technical: `Role-specific technical/skills questions for a ${role}, realistic for a returner (not trick questions).`,
    }[type];

    const result = await generateJson({
      label: 'coach/questions',
      system: [
        'You are an interview coach for women returning to work after a career break.',
        gapContext(gapStatus),
        `Generate exactly 5 interview questions for the role "${role}". Type: ${type}. ${typeGuide}`,
        gapStatus === 'onBreak' ? 'Keep them approachable: these are for low-pressure early practice.' : '',
        type === 'behavioral' ? 'Return {questions: [{question, starHint}]}.' : 'Return {questions: [{question}]} (no starHint).',
      ]
        .filter(Boolean)
        .join('\n'),
      parts: [{ text: `Her break activities: ${breakActivities.length ? breakActivities.join('; ') : '(none given)'}` }],
      schema: questionsResponse(type),
      mock: () => mockQuestions(role, type, breakActivities),
      temperature: 0.8,
    });
    if (type !== 'behavioral') result.data.questions = result.data.questions.map(({ question }) => ({ question }));
    send(res, result);
  }),
);
