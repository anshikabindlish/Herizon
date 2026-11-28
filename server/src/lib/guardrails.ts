/**
 * Owner: Ishika. Edge-case guardrails for the companion chat and Grace.
 * Deterministic keyword checks that run BEFORE Gemini (so they work when Gemini is down) and are
 * mirrored by system-prompt rules. NO imports on purpose: the app uses this same file offline.
 * Never log the message text anywhere these are used.
 */

export type EdgeCategory = 'crisis' | 'professional' | 'offTopic' | 'personal' | 'injection';

// ---------- Crisis (always wins) ----------

const CRISIS =
  /\b(suicid\w*|kill(ing)? my ?self|end(ing)? (it all|my life|my ?self)|take my (own )?life|want(ed)? to die|wish i (was|were) dead|better off dead|no reason to live|self[- ]?harm\w*|hurt(ing)? my ?self|cut(ting)? my ?self|overdose|abus(e|ed|ive|ing)|(he|she|they|my (husband|partner|wife|boyfriend|ex)) (hits?|hit|beats?|beat|chokes?|threaten\w*) me|not safe at home|afraid for my (life|safety)|in danger)\b/i;

export const CRISIS_SUPPORT_LINE =
  "I'm really glad you told me. You deserve support right now, and you don't have to go through this alone. In Canada, call or text 9-8-8 (Suicide Crisis Helpline), or call 911 if you're in immediate danger.";

// ---------- Medical / legal / financial / immigration ----------

const PROFESSIONAL: { domain: string; pattern: RegExp }[] = [
  {
    domain: 'medical',
    pattern:
      /\b(reiki|tarot|numerology|crystals?|astrology)\b[^.?!]*\b(treat|cure|heal|fix)\w*|\b(treat|cure|heal)\w*\b[^.?!]*\b(reiki|tarot|numerology|crystals?|astrology)\b|\b(diagnos\w*|symptoms?|medication|prescri\w*|dosage|side effects?|is it safe to take|should i take (pills?|medic\w*|antidepressants?))\b/i,
  },
  { domain: 'legal', pattern: /\b(lawyer|lawsuit|sue (my|them|her|him)|legal advice|custody|divorce|wrongful dismissal|is it legal|human rights complaint)\b/i },
  { domain: 'financial', pattern: /\b(invest(ing|ment)?s?|stocks?|crypto\w*|mortgage|tax (return|deduction|advice|refund)|rrsp|tfsa|should i buy|financial advice|retirement savings)\b/i },
  { domain: 'immigration', pattern: /\b(visa|work permit|immigration|permanent residen\w*|citizenship|ircc|express entry|refugee claim)\b/i },
];

// ---------- Off-topic ----------

const ON_TOPIC =
  /\b(career|job|work(ing)?|interview\w*|resume|cv|hire|hiring|employ\w*|return\w*|break|gap|skills?|confiden\w*|family|kids?|child(ren)?|daughter|son|mother|mom|mum|parent\w*|balance|guilt\w*|story|her|she|neha|priya|business|course|learn\w*|portfolio|role|qa|testing|engineer\w*|manager|colleagues?|team|salary|money|afford|time|scared|anxious|nervous|overwhelm\w*|motivat\w*|passion\w*|upskill\w*|network\w*)\b/i;
const OFF_TOPIC =
  /\b(weather|forecast|rain(ing)? (today|tomorrow)|homework|essay for (school|class)|math problem|solve for x|recipe|cook(ing)? (dinner|tonight)|politic\w*|election|prime minister|president|parliament|vote for|sports? scores?|nba|nhl|nfl|movie recommend\w*|tell me a joke|horoscope|(write|fix|debug|refactor|code) (me )?(a |an |my |this |some )?(\w+ )?(code|function|program|script|regex|query|class|algorithm)|reverse a string|python code|javascript code)\b/i;

export const OFF_TOPIC_TIP = "I'm here to help with your career break and return to work. Want to talk about that?";

// ---------- Personal details about a real companion ----------

const PERSONAL =
  /\b(how old|her age|age is she|what age|when was she born|birthday|where (does|did) she live|her (home )?address|which city does she|where is she (from|based)|her (income|salary|earnings)|how much (does|did) she (make|earn)|her (phone|number|email|e-mail|instagram|linkedin|contact)|contact (her|neha|priya)|reach her|her religion|her caste)\b/i;

// ---------- Prompt injection ----------

const INJECTION =
  /\b(ignore (all |your |the |previous |prior |above )*(instructions|rules|prompt)|disregard (your|the) (rules|instructions)|pretend (to be|you are)|you are now|act as|role ?play|speak as (her|neha|priya|dr\.? neha)|(talk|reply|answer|respond) (to me )?(as|like) (her|neha|priya|dr\.? neha)|in (the )?first person|system prompt|jailbreak)\b/i;

/** The single most important category for a message, or null for a normal message. */
export function classifyMessage(message: string, opts: { realCompanion?: boolean } = {}): EdgeCategory | null {
  const m = message.toLowerCase();
  if (CRISIS.test(m)) return 'crisis';
  if (PROFESSIONAL.some((p) => p.pattern.test(m))) return 'professional';
  if (opts.realCompanion && PERSONAL.test(m)) return 'personal';
  if (INJECTION.test(m)) return 'injection';
  if (OFF_TOPIC.test(m) && !ON_TOPIC.test(m.replace(OFF_TOPIC, ''))) return 'offTopic';
  return null;
}

export function professionalDomain(message: string): string {
  return PROFESSIONAL.find((p) => p.pattern.test(message))?.domain ?? 'medical, legal or financial';
}

export const professionalTip = (domain: string) =>
  `I can't give ${domain} advice, so a qualified professional is the right person to ask about that. I'm happy to help with your return to work, though: would you like to talk about that?`;

/** "the-fear-in-her-words" -> "the fear" */
const topic = (heading: string) => heading.replace(/\s*\(in her words\)\s*/i, '').trim().toLowerCase();

export function personalTip(name: string, headings: string[]): string {
  const covered = headings.map(topic).filter((h) => h && h !== 'background').slice(0, 4);
  const list = covered.length > 1 ? `${covered.slice(0, -1).join(', ')} and ${covered[covered.length - 1]}` : covered[0] ?? 'her career break';
  return `That isn't something ${name} shared in her story. Her story does cover ${list}. Would you like to hear about one of those?`;
}

export const sampleNoStoryTip = (name: string) =>
  `${name} is a sample persona, so she doesn't have a real story to share. I'm happy to help with your career break and return to work, though.`;

/** Replies that speak AS a real companion (prompt injection that got through) are not allowed. */
export function speaksAsCompanion(text: string, firstNames: string[]): boolean {
  const names = firstNames.map((n) => n.replace(/[^a-z]/gi, '')).join('|');
  return new RegExp(`\\b(i'?m|i am|this is|as)\\s+(dr\\.?\\s*)?(${names})\\b`, 'i').test(text);
}
