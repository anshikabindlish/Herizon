import { Router } from 'express';
import { z } from 'zod';
import { generateJson } from '../lib/gemini.js';
import { loadTranscript, retrieve, excerptIsGrounded, extractExcerpts, isValidCompanionId } from '../lib/rag.js';
import { GapStatus, gapContext, send, badRequest, asyncRoute } from '../lib/common.js';

export const companion = Router();

const ChatRequest = z.object({
  companionId: z.string().refine(isValidCompanionId, 'Invalid companionId'),
  message: z.string().trim().min(1).max(4000),
  history: z
    .array(z.object({ role: z.enum(['user', 'companion', 'assistant', 'model']), text: z.string().max(4000) }))
    .max(30)
    .default([]),
  gapStatus: GapStatus,
});

const ChatResponse = z.object({
  fromStory: z
    .object({ text: z.string().min(1), sourceExcerpt: z.string().min(1), chunkId: z.string().min(1) })
    .nullable(),
  generalTip: z.object({ text: z.string().min(1) }),
  supportLine: z.string().min(1).optional(),
});
type ChatResponse = z.infer<typeof ChatResponse>;

const OVERWHELM_RE =
  /\b(overwhelm\w*|anxious|anxiety|panic\w*|scared|terrified|exhausted|burn(ed|t)? ?out|can'?t cope|too much|hopeless|stuck|lost|crying|cry|stress(ed|ful)?|drowning|failing|failure|worthless|giving up)\b/i;

function mockChat(message: string, gapStatus: GapStatus): ChatResponse {
  const tip =
    gapStatus === 'onBreak'
      ? "There's no rush. One small, low-pressure step this week, like jotting down three things you've handled during your break that you're proud of, gives you something to build on whenever you're ready."
      : 'Try a one-line answer you can say out loud for "Tell me about your break": what you did, what you learned, and why you\'re excited to come back now. Practise it until it feels natural.';
  return {
    fromStory: null,
    generalTip: { text: tip },
    ...(OVERWHELM_RE.test(message)
      ? { supportLine: "It sounds like a lot right now, and that's completely understandable. You don't have to figure it all out today." }
      : {}),
  };
}

companion.post(
  '/chat',
  asyncRoute(async (req, res) => {
    const parsed = ChatRequest.safeParse(req.body);
    if (!parsed.success) return badRequest(res, parsed.error);
    const { companionId, message, history, gapStatus } = parsed.data;

    const transcript = await loadTranscript(companionId);
    if (!transcript) return res.status(404).json({ error: `Unknown companion: ${companionId}` });

    const recentUser = history.filter((h) => h.role === 'user').slice(-2).map((h) => h.text).join(' ');
    const hits = retrieve(transcript.chunks, `${message} ${message} ${recentUser}`, 3);
    const hasContext = hits.length > 0;

    const name = companionId.charAt(0).toUpperCase() + companionId.slice(1);
    const system = [
      `You are the voice of a peer-support companion app pairing women on or after a career break with ${name}, a real woman who went through one. You are NOT ${name}; you relay what her interview transcript actually says, and add your own general advice separately.`,
      gapContext(gapStatus),
      'Return JSON with:',
      `- fromStory: ONLY if one of the provided transcript excerpts is genuinely relevant to the user's message. "text" relays what ${name} said in third person (e.g. "${name} found that...") and must quote or closely paraphrase the excerpt. "sourceExcerpt" must be copied VERBATIM from that excerpt (1-3 sentences of ${name}'s own words, not an interviewer's). "chunkId" is the excerpt's id. If nothing is relevant, or no excerpts are given, fromStory MUST be null.`,
      `- NEVER invent, embellish, or infer ${name}'s words, feelings, or life details beyond what the excerpt literally says.`,
      '- generalTip: your own warm, concrete, practical advice (2-4 sentences). Do not attribute it to anyone.',
      "- supportLine: include ONLY if the user sounds overwhelmed, anxious, or low. One gentle, validating sentence. No clinical language, no toxic positivity. Otherwise omit the field.",
    ].join('\n');

    const context = hasContext
      ? hits.map((h) => `<excerpt id="${h.id}">\n${h.text}\n</excerpt>`).join('\n')
      : '(no relevant excerpts; fromStory must be null)';
    const convo = history
      .slice(-10)
      .map((h) => `${h.role === 'user' ? 'User' : 'Companion'}: ${h.text}`)
      .join('\n');

    const result = await generateJson({
      label: 'companion/chat',
      system,
      parts: [
        {
          text: `Transcript excerpts from ${name}'s interview:\n${context}\n\nConversation so far:\n${convo || '(none)'}\n\nUser's new message:\n${message}`,
        },
      ],
      schema: ChatResponse,
      mock: () => mockChat(message, gapStatus),
    });

    // Grounding guard: drop fromStory unless it cites a retrieved chunk and its excerpt really appears there.
    const story = result.data.fromStory;
    if (story) {
      const chunk = hits.find((h) => h.id === story.chunkId);
      if (!excerptIsGrounded(story.sourceExcerpt, chunk)) {
        console.warn('[companion/chat] dropped ungrounded fromStory', { chunkId: story.chunkId });
        result.data.fromStory = null;
      }
    }
    send(res, result);
  }),
);

companion.get(
  '/:id/excerpts',
  asyncRoute(async (req, res) => {
    const id = String(req.params.id);
    if (!isValidCompanionId(id)) return res.status(400).json({ error: 'Invalid companion id' });
    const transcript = await loadTranscript(id);
    if (!transcript) return res.status(404).json({ error: `Unknown companion: ${id}` });
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    res.json(extractExcerpts(transcript, limit));
  }),
);
