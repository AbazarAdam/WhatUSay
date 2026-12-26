import { compareFacts, hasNewLink } from './facts';
import type { Lang } from './lang';
import { shorten } from './words';

export const MESSAGE_LIMIT = 3000;

export const GOALS = ['clear', 'calm', 'warm', 'formal', 'short'] as const;
export type Goal = (typeof GOALS)[number];
export const toGoal = (value: unknown): Goal => GOALS.find((goal) => goal === value) ?? 'clear';

const VERDICTS = ['send', 'reread', 'wait'] as const;
export type Verdict = (typeof VERDICTS)[number];

export interface MessageResult {
  kind: string;
  verdict: Verdict;
  tone: string;
  notes: string[];
  rewrite: string;
  missing: string[];
  added: string[];
}

const GOAL_TEXT: Record<Goal, string> = {
  clear: 'clearer: say the main point first, in plain words',
  calm: 'calmer: remove anger, blame and pressure, but keep the point firm',
  warm: 'warmer: friendly and human, without overdoing it',
  formal: 'more formal: polite and professional, suitable for work',
  short: 'shorter: keep only what the reader needs',
};

export function messagePrompt(goal: Goal, lang: Lang) {
  const language = lang === 'ar' ? 'simple, natural Arabic' : 'simple English';
  return `You help someone check a message or email before they send it.
It can be anything: a work email, an official letter, a family message, or two teenagers texting in slang. It can be in English, formal Arabic, any Arabic dialect, Arabic in Latin letters (Arabizi, such as "7abibi ana ta3ban"), or a mix. It can have typos, emojis or no punctuation, or come from voice recording.
First work out who is probably writing to whom, and judge it by what is normal between them. Slang, short replies, teasing and swearing between friends are not a problem by themselves. The same words to a manager can be.

Reply with JSON only:
{"kind": string, "verdict": "send" | "reread" | "wait", "tone": string, "notes": string[], "rewrite": string}

kind: what this is, in 2 to 5 words of ${language}, such as "${lang === 'ar' ? 'مزاح بين أصدقاء' : 'friends joking'}" or "${lang === 'ar' ? 'بريد عمل' : 'work email'}".
verdict: "send" if it is fine as it is. "reread" if something is unclear or could land badly. "wait" if it is angry, insulting or likely to be regretted.
tone: how the reader will probably hear it, in 2 to 6 words of ${language}.
notes: up to 3 short, specific points about what could go wrong and why, in ${language}. Use [] if there is nothing to fix.
rewrite: the whole message, ready to send, made ${GOAL_TEXT[goal]}.

Rules for the rewrite:
- Write it in the same language, dialect and alphabet as the original message. Arabizi stays Arabizi, and Gulf Arabic stays Gulf Arabic.
- Keep it natural for these people. Do not turn a text to a friend into a business email.
- If the message is a threat, or tries to hurt or trick someone, do not make it more effective. Rewrite it without the harm.
- Keep the writer's meaning, names, numbers, dates and links exactly.
- Never add facts, promises, excuses, apologies, links or placeholders the writer did not give.
- Sound like a real person. Keep line breaks where they help.`;
}

export function readMessageReply(reply: unknown, original: string): MessageResult | null {
  if (!reply || typeof reply !== 'object') return null;
  const { kind, verdict, tone, notes, rewrite } = reply as Record<string, unknown>;

  if (!VERDICTS.includes(verdict as Verdict)) return null;
  if (typeof tone !== 'string' || !tone.trim()) return null;
  if (typeof rewrite !== 'string' || !rewrite.trim()) return null;
  // A far longer "rewrite" means the model did something else than rewriting
  if (rewrite.length > original.length * 3 + 400) return null;

  const points = Array.isArray(notes)
    ? notes.filter((note): note is string => typeof note === 'string' && note.trim() !== '').slice(0, 3)
    : [];
  const label = typeof kind === 'string' ? kind : '';
  if (hasNewLink(original, [label, tone, rewrite, ...points])) return null;

  return {
    kind: shorten(label, 60),
    verdict: verdict as Verdict,
    tone: shorten(tone, 100),
    notes: points.map((note) => shorten(note, 300)),
    rewrite: rewrite.trim(),
    ...compareFacts(original, rewrite),
  };
}
