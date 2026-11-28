/** Owner: Ishika. Companion chat call, wrapped in withFallback (mock within 4 s). */
import { API_BASE_URL } from '@/config';
import { withFallback } from '@/lib/withFallback';
import type { GapStatus } from '@/state/types';

import {
  classifyMessage,
  CRISIS_SUPPORT_LINE,
  OFF_TOPIC_TIP,
  professionalDomain,
  professionalTip,
} from '../../../server/src/lib/guardrails';

export interface CompanionReply {
  fromStory: { text: string; sourceExcerpt: string; chunkId: string; isDirectQuote: boolean } | null;
  generalTip: { text: string };
  supportLine?: string;
  /** True when the server couldn't be reached and this is the offline reply. */
  offline?: boolean;
  /** Crisis safety reply: show only the support line. */
  crisis?: boolean;
}

export interface ChatTurn {
  role: 'user' | 'companion';
  text: string;
}

const OVERWHELM = /\b(overwhelm\w*|anxious|anxiety|panic\w*|scared|terrified|exhausted|can'?t cope|too much|hopeless|stuck|lost|guilty|crying|stress(ed|ful)?|worthless|giving up)\b/i;

/** Offline reply: a general tip only. Never a story or a quote (we can't check it against her words offline). */
export function mockReply(message: string, gapStatus: GapStatus | null): CompanionReply {
  // Same guardrails as the server, so they hold offline too.
  const category = classifyMessage(message);
  if (category === 'crisis') return { offline: true, crisis: true, fromStory: null, generalTip: { text: '' }, supportLine: CRISIS_SUPPORT_LINE };
  if (category === 'offTopic') return { offline: true, fromStory: null, generalTip: { text: OFF_TOPIC_TIP } };
  if (category === 'professional') return { offline: true, fromStory: null, generalTip: { text: professionalTip(professionalDomain(message)) } };
  return {
    offline: true,
    fromStory: null,
    generalTip: {
      text:
        gapStatus === 'onBreak'
          ? "There's no rush. One small step this week, like noting three things you've handled during your break that you're proud of, gives you something to build on whenever you're ready."
          : 'Try a one-line answer you can say out loud for "Tell me about your break": what you did, what you learned, and why you are ready now. Practise it until it feels natural.',
    },
    ...(OVERWHELM.test(message) ? { supportLine: "It sounds like a lot right now, and that's completely understandable. You don't have to figure it all out today." } : {}),
  };
}

export async function sendCompanionMessage(input: {
  companionId: string;
  message: string;
  history: ChatTurn[];
  gapStatus: GapStatus | null;
}): Promise<CompanionReply> {
  const { companionId, message, history, gapStatus } = input;
  return withFallback(
    async (signal) => {
      const res = await fetch(`${API_BASE_URL}/api/companion/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companionId, message, history: history.slice(-10), gapStatus: gapStatus ?? 'returning' }),
        signal,
      });
      if (!res.ok) throw new Error(`companion/chat ${res.status}`);
      return (await res.json()) as CompanionReply;
    },
    () => mockReply(message, gapStatus),
  );
}
