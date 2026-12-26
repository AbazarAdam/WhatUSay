import { hasNewLink } from './facts';
import type { Lang } from './lang';
import { aboutSelfPercent } from './pronouns';
import { parseTranscript, type Turn } from './transcript';
import { countWords, shorten, toPercentages } from './words';

export const CONVERSATION_LIMIT = 4000;

// In a bigger group, only those who talked most are shown
const MAX_PEOPLE = 8;
const EVERYONE = 'Everyone';

export interface PersonStats {
  // Empty when the text has no names
  name: string;
  turns: number;
  share: number;
  aboutSelf: number | null;
}

export interface Person extends PersonStats {
  interruptions: number | null;
  mood: string;
  tip: string;
}

export interface ConversationResult {
  kind: string;
  summary: string;
  people: Person[];
  moment: { name: string; original: string; better: string } | null;
}

// Everything that can be counted is counted here, not by the model
export function measure(text: string): { turns: Turn[]; people: PersonStats[] } {
  const parsed = parseTranscript(text);
  const turns = parsed.length > 0 ? parsed : [{ name: '', text: text.trim() }];
  const names = [...new Set(turns.map((turn) => turn.name))];
  const speech = names.map((name) =>
    turns.filter((turn) => turn.name === name).map((turn) => turn.text).join('\n')
  );
  const shares = toPercentages(speech.map(countWords));

  return {
    turns,
    people: names
      .map((name, i) => ({
        name,
        turns: turns.filter((turn) => turn.name === name).length,
        share: shares[i],
        aboutSelf: aboutSelfPercent(speech[i]),
      }))
      .sort((a, b) => (names.length > MAX_PEOPLE ? b.share - a.share : 0))
      .slice(0, MAX_PEOPLE),
  };
}

// The names travel with the untrusted text, never inside the instructions
export function toTranscript(turns: Turn[], people: PersonStats[]) {
  const names = people.map((person) => person.name || EVERYONE).join(' | ');
  const lines = turns.map((turn) => (turn.name ? `${turn.name}: ${turn.text}` : turn.text));
  return `People: ${names}\n\n${lines.join('\n')}`;
}

export function conversationPrompt(lang: Lang) {
  const language = lang === 'ar' ? 'simple, natural Arabic' : 'simple English';
  return `You help people understand how a conversation went. Be fair to everyone and specific.
It can be anything: a work meeting, an official complaint, a family talk, a couple arguing, a group chat, or two teenagers texting in slang. It can be in English, formal Arabic, any Arabic dialect, Arabic in Latin letters (Arabizi, such as "7abibi ana ta3ban"), or a mix. It can have typos, emojis or no punctuation, or come from voice recording with wrong words.
First work out who these people probably are to each other, and judge by what is normal between them. Slang, teasing, sarcasm and swearing between friends can be friendly. "Bro ur dead 💀" is usually a joke, not a threat. Do not invent conflict where there is none.

The text starts with a "People:" line, followed by the conversation.

Reply with JSON only:
{"kind": string, "summary": string, "people": [{"name": string, "mood": string, "interruptions": number, "tip": string}], "moment": {"original": string, "better": string} | null}

kind: what this is, in 2 to 5 words of ${language}, such as "${lang === 'ar' ? 'مزاح بين أصدقاء' : 'friends joking'}" or "${lang === 'ar' ? 'اجتماع عمل' : 'work meeting'}".
summary: what happened and how it ended, in 1 or 2 short sentences of ${language}.
people: exactly one entry for each name in the "People:" line, with the name copied exactly.
mood: how this person came across, in 2 to 5 words of ${language}.
interruptions: how many times this person cut in before someone else finished. Count each time once, only for the person who cut in, and only with clear signs such as "sorry to interrupt" or someone answering "let me finish". Otherwise 0. Sending several messages in a row is not interrupting.
tip: one practical thing this person could do better next time, in one short sentence of ${language}. Use "" if they did well.
moment: the one sentence that hurt the conversation most. "original" is copied word for word from the conversation without the name. "better" says the same thing in a kinder or clearer way, as that person would say it, in the same language, dialect and alphabet as the original. Use null when nothing hurt the conversation, such as friendly or neutral talk.`;
}

const simplify = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function readConversationReply(
  reply: unknown,
  turns: Turn[],
  people: PersonStats[]
): ConversationResult | null {
  if (!reply || typeof reply !== 'object') return null;
  const data = reply as Record<string, unknown>;
  if (typeof data.summary !== 'string' || !data.summary.trim()) return null;
  if (!Array.isArray(data.people)) return null;

  const entries = data.people.filter(
    (entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === 'object'
  );
  const string = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

  const merged = people.map((person) => {
    const entry =
      entries.find((e) => simplify(string(e.name)) === simplify(person.name)) ??
      (people.length === 1 ? entries[0] : undefined);
    const count = Number(entry?.interruptions);
    return {
      ...person,
      // Nobody can cut in more often than they spoke
      interruptions:
        person.name && Number.isFinite(count) && count >= 0
          ? Math.min(Math.round(count), person.turns)
          : null,
      mood: shorten(string(entry?.mood), 80),
      tip: shorten(string(entry?.tip), 300),
    };
  });
  if (merged.every((person) => !person.mood)) return null;

  const result = {
    kind: shorten(string(data.kind), 60),
    summary: shorten(data.summary, 500),
    people: merged,
    moment: readMoment(data.moment, turns),
  };
  const answers = [result.kind, result.summary, result.moment?.better ?? '', ...merged.flatMap((p) => [p.mood, p.tip])];
  return hasNewLink(turns.map((turn) => turn.text).join('\n'), answers) ? null : result;
}

// Only show a quote that someone really said, under the name of who said it
function readMoment(moment: unknown, turns: Turn[]): ConversationResult['moment'] {
  if (!moment || typeof moment !== 'object') return null;
  const { original, better } = moment as Record<string, unknown>;
  if (typeof original !== 'string' || typeof better !== 'string') return null;

  const quote = simplify(original);
  if (!quote || !better.trim() || quote === simplify(better)) return null;
  if (better.length > original.length * 3 + 200) return null;
  const turn = turns.find((t) => ` ${simplify(t.text)} `.includes(` ${quote} `));
  return turn ? { name: turn.name, original: original.trim(), better: better.trim() } : null;
}
