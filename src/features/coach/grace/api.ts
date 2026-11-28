/**
 * Owner: Ishika. Grace's two server calls, both wrapped in withFallback (mock within 4 s):
 *   POST /api/coach/session   practice turn (question, feedback, what's next)
 *   POST /api/coach/feedback  gap story feedback, from audio (web) or typed text
 * The offline fallback is the same rule-based Grace the server uses (server/src/lib/graceBank.ts).
 */
import { API_BASE_URL } from '@/config';
import { withFallback } from '@/lib/withFallback';

import {
  classifyMessage,
  CRISIS_SUPPORT_LINE,
  OFF_TOPIC_TIP,
  professionalDomain,
  professionalTip,
} from '../../../../server/src/lib/guardrails';
import type { RecordedAudio } from '../recorder';
import { BANK, GAP_STORY_QUESTION, mockGrace, scoreAnswer, type GraceFeedback, type GraceReply, type GraceRequest } from './bank';

export type ReplySource = 'gemini' | 'mock' | 'offline';

async function postJson<T>(path: string, body: unknown, signal: AbortSignal): Promise<{ data: T; source: ReplySource }> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return { data: (await res.json()) as T, source: res.headers.get('X-Response-Source') === 'gemini' ? 'gemini' : 'mock' };
}

/** Offline Grace with the same guardrails as the server. */
function offlineGrace(req: GraceRequest): GraceReply {
  const category = req.answer ? classifyMessage(req.answer) : null;
  if (category === 'crisis') return { message: "Let's pause the practice for now. You matter more than any interview.", supportLine: CRISIS_SUPPORT_LINE, crisis: true };
  if (category === 'offTopic' || category === 'professional') {
    const asked = [...req.history].reverse().find((h) => h.role === 'grace')?.text;
    return {
      message: category === 'offTopic' ? `${OFF_TOPIC_TIP} Let's pick up where we were.` : professionalTip(professionalDomain(req.answer!)),
      ...(asked ? { question: asked } : {}),
    };
  }
  return mockGrace(req);
}

export async function coachSession(req: GraceRequest): Promise<GraceReply & { source: ReplySource }> {
  const { data, source } = await withFallback(
    (signal) => postJson<GraceReply>('/api/coach/session', req, signal),
    () => ({ data: offlineGrace(req), source: 'offline' as ReplySource }),
  );
  return { ...data, source };
}

export interface GapStoryResult {
  transcript: string;
  feedback: GraceFeedback;
  confidenceTip: string;
  source: ReplySource;
  /** True when audio couldn't be heard (offline): she's invited to type the key lines. */
  needsTyping?: boolean;
}

interface FeedbackResponse {
  transcript: string;
  strengths: string[];
  tryThis: string[];
  confidenceTip: string;
}

const gapQuestion = BANK.find((q) => q.id === 'gap-main');

/** Gap story feedback. The score and weak spots come from the same transparent rules as the mock. */
export async function gapStoryFeedback(input: {
  audio?: RecordedAudio;
  text?: string;
  gapStatus: GraceRequest['gapStatus'];
}): Promise<GapStoryResult> {
  const { audio, text = '', gapStatus } = input;

  const offline = (): { data: FeedbackResponse; source: ReplySource } => {
    if (audio && !text.trim()) {
      return {
        source: 'offline',
        data: {
          transcript: '',
          strengths: ['You said your whole answer out loud, which is the hardest part.', 'You kept going to the end.'],
          tryThis: ["The coach couldn't listen just now. Type your key lines below and you'll get detailed feedback."],
          confidenceTip: 'Saying it out loud is what makes it feel natural on the day.',
        },
      };
    }
    const fb = scoreAnswer(gapQuestion, text, gapStatus);
    return {
      source: 'offline',
      data: {
        transcript: text,
        strengths: fb.strengths,
        tryThis: fb.tryThis,
        confidenceTip: gapStatus === 'onBreak' ? 'This is an early draft. Every version makes the next one easier.' : 'A calm first sentence sets the tone for everything after it.',
      },
    };
  };

  const call = async (signal: AbortSignal) => {
    if (audio) {
      const form = new FormData();
      form.append('question', GAP_STORY_QUESTION);
      form.append('gapStatus', gapStatus);
      if (audio.formPart instanceof Blob) form.append('audio', audio.formPart, `gap-story.${audio.mimeType.includes('mp4') ? 'm4a' : 'webm'}`);
      // React Native's FormData uploads a file from { uri, name, type }.
      else form.append('audio', audio.formPart as unknown as Blob);
      const res = await fetch(`${API_BASE_URL}/api/coach/feedback`, { method: 'POST', body: form, signal });
      if (!res.ok) throw new Error(`/api/coach/feedback ${res.status}`);
      return { data: (await res.json()) as FeedbackResponse, source: (res.headers.get('X-Response-Source') === 'gemini' ? 'gemini' : 'mock') as ReplySource };
    }
    return postJson<FeedbackResponse>('/api/coach/feedback', { text, question: GAP_STORY_QUESTION, gapStatus }, signal);
  };

  const { data, source } = await withFallback(call, offline);
  const transcript = data.transcript || text;
  const needsTyping = !transcript.trim();
  const rules = scoreAnswer(gapQuestion, transcript, gapStatus);
  return {
    transcript,
    confidenceTip: data.confidenceTip,
    source,
    needsTyping,
    feedback: {
      strengths: data.strengths.slice(0, 2),
      tryThis: data.tryThis.slice(0, 1),
      score: needsTyping ? 60 : rules.score,
      weakSpots: needsTyping ? [] : rules.weakSpots,
    },
  };
}
