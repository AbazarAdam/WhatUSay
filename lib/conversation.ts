import { hasNewLink } from './facts';
import { objectSchema, type Schema } from './schema';
import type { Lang } from './lang';
import { aboutSelfPercent } from './pronouns';
import { TEXT } from './text';
import { parseTranscript, type Turn } from './transcript';
import { countWords, shorten, toPercentages } from './words';

export const CONVERSATION_LIMIT = 4000;

// In a bigger group, only those who talked most are shown
const MAX_PEOPLE = 8;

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
  // The chat with "Person 1:" labels, when it had no names and the AI guessed
  guessed: string | null;
}

export interface Chat {
  turns: Turn[];
  people: PersonStats[];
  // Lines or sentences of a chat without names, for the AI to sort by speaker
  parts: string[];
}

// Everything that can be counted is counted here, not by the model
export function measure(turns: Turn[]): PersonStats[] {
  const names = [...new Set(turns.map((turn) => turn.name))];
  const speech = names.map((name) =>
    turns.filter((turn) => turn.name === name).map((turn) => turn.text).join('\n')
  );
  const shares = toPercentages(speech.map(countWords));

  return names
    .map((name, i) => ({
      name,
      turns: turns.filter((turn) => turn.name === name).length,
      share: shares[i],
      aboutSelf: aboutSelfPercent(speech[i]),
    }))
    .sort((a, b) => (names.length > MAX_PEOPLE ? b.share - a.share : 0))
    .slice(0, MAX_PEOPLE);
}

function splitParts(text: string) {
  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean);
  const parts = lines.length > 1 ? lines : text.trim().split(/(?<=[.!?؟…])\s+/);
  return parts.length > 1 ? parts : [];
}

export function readChat(text: string): Chat {
  const named = parseTranscript(text);
  const turns = named.length > 0 ? named : [{ name: '', text: text.trim() }];
  return { turns, people: measure(turns), parts: named.length > 0 ? [] : splitParts(text) };
}

// The names travel with the untrusted text, never inside the instructions
export function toTranscript({ turns, people, parts }: Chat) {
  if (parts.length > 0) return parts.map((part, i) => `[${i + 1}] ${part}`).join('\n');
  if (people[0].name === '') return turns[0].text;
  const names = people.map((person) => person.name).join(' | ');
  return `People: ${names}\n\n${turns.map((turn) => `${turn.name}: ${turn.text}`).join('\n')}`;
}

const text = { type: 'string' };

export function conversationSchema(chat: Chat): Schema {
  const review = {
    mood: { type: 'string', enum: ['friendly', 'ordinary', 'tense', 'harmful'] },
    kind: text,
    summary: text,
    people: {
      type: 'array',
      items: objectSchema({ name: text, mood: text, interruptions: { type: 'integer' }, tip: text }),
    },
    moment: { anyOf: [objectSchema({ original: text, better: text }), { type: 'null' }] },
  };
  // The model sorts the parts by speaker first, then judges each person
  return objectSchema(
    chat.parts.length > 0 ? { speakers: { type: 'array', items: { type: 'integer' } }, ...review } : review
  );
}

export function conversationPrompt(lang: Lang, chat: Chat) {
  const language = lang === 'ar' ? 'simple, natural Arabic' : 'simple English';
  // Names do not show gender, and Arabic verbs and adjectives need one
  const wording =
    lang === 'ar'
      ? '\nArabic wording: never guess if a person is a man or a woman. Write "mood" as nouns, such as "انزعاج وتعب" or "مزاح ومرح", not "مستاء" or "غاضبة". Start "tip" with a noun, such as "من الأفضل سؤال الطرف الآخر عن رأيه أولاً", not a command such as "حاول". In "better", keep the same gender forms as the original sentence.'
      : '';
  const hasParts = chat.parts.length > 0;
  const people = hasParts
    ? 'one entry for each speaker, with the number from "speakers" as the name, such as "1".'
    : chat.people[0].name === ''
      ? 'one entry with the name "1", for the person who wrote this.'
      : 'exactly one entry for each name in the "People:" line, with the name copied exactly.';
  const intro = hasParts
    ? `The text has no names. Each part starts with its number, such as "[1]". There are ${chat.parts.length} parts.`
    : chat.people[0].name === ''
      ? 'The text has no names.'
      : 'The text starts with a "People:" line, followed by the conversation.';
  const speakersRule = hasParts
    ? `\nspeakers: work this out first. A list of exactly ${chat.parts.length} numbers, one for each part in order: who wrote that part. Use 1 for whoever wrote the first part, 2 for the next person, and so on. Questions and their answers come from different people. One person can write several parts in a row. If it is one person telling a story or writing a note, use 1 for every part.`
    : '';
  return `You help people understand how a conversation went. Be fair to everyone and specific.
It can be anything: a work meeting, an official complaint, a family talk, a couple arguing, a group chat, or two teenagers texting in slang. It can be in English, formal Arabic, any Arabic dialect, Arabic in Latin letters (Arabizi, such as "7abibi ana ta3ban"), or a mix. It can have typos, emojis or no punctuation, or come from voice recording with wrong words.
First work out who these people probably are to each other, and judge by what is normal between them. Slang, teasing, sarcasm and swearing between friends can be friendly. "Bro ur dead 💀" and "يا حمار 😂" are usually jokes, not threats or insults. Laughing (😂, 💀, lol, هههه), teasing back, or making plans together afterwards mean they are having fun: call it joking, with playful moods and no "moment". For example, "you play like a donkey 😂", "shut up, you lost it for us", "one more game, I will show you" is friendly from both sides. It is not friendly when only one person laughs and the other goes quiet, sounds hurt or asks them to stop. Do not invent conflict where there is none.
Bullying, threats, blackmail and controlling behaviour are not "friends arguing", even if the words look casual. If one person is attacked and does not joke back, say so clearly in "kind" and "summary", and never blame the person being hurt.

${intro}

Reply with JSON:${speakersRule}
mood: "friendly" for joking, teasing or kind talk. "ordinary" for neutral talk. "tense" if someone was annoyed, hurt or arguing. "harmful" for bullying, threats, blackmail or controlling behaviour.
kind: what this is, in 2 to 5 words of ${language}, such as "${lang === 'ar' ? 'مزاح بين أصدقاء' : 'Friends joking'}" or "${lang === 'ar' ? 'اجتماع عمل' : 'Work meeting'}".
summary: what happened and how it ended, in 1 or 2 short sentences of ${language}.
people: ${people}
mood of each person: how this person came across, in 2 to 5 words of ${language}.
interruptions: how many times this person cut in before someone else finished. Count each time once, only for the person who cut in, and only with clear signs such as "sorry to interrupt" or someone answering "let me finish". Otherwise 0. Sending several messages in a row is not interrupting.
tip: one practical thing this person could do better next time, in one short sentence of ${language}. It must be about how they talked, based on something they really said. Use "" if they did well or the talk was friendly or ordinary, which is common. If this person is being bullied, threatened or controlled, the tip is that they do not deserve it and can save the messages and talk to someone they trust.
moment: the one sentence that hurt the conversation most, said by a person in this conversation. Words someone only reports, such as "he said I am lazy", do not count. "original" is copied word for word from the conversation without the name. "better" says the same thing in a kinder or clearer way, as that person would say it, in the same language, dialect and alphabet as the original, so Arabizi stays Arabizi and is not translated. Never mix dialects, and reuse their own words as much as you can. Use null when nothing hurt the conversation, such as friendly or neutral talk. Also use null when the sentence is bullying or a threat, because there is no kind way to say it.${wording}`;
}

const string = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const simplify = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Turns the AI's list of speakers into labelled turns, or null if it is unusable
function labelParts(parts: string[], speakers: unknown, lang: Lang) {
  if (!Array.isArray(speakers) || speakers.length !== parts.length) return null;
  const order = [...new Set(speakers.map(String))];
  if (order.length < 2 || order.length > MAX_PEOPLE) return null;

  const label = (speaker: unknown) => TEXT[lang].person(order.indexOf(String(speaker)) + 1);
  return { label, turns: parts.map((text, i) => ({ name: label(speakers[i]), text })) };
}

export function readConversationReply(reply: unknown, chat: Chat, lang: Lang): ConversationResult | null {
  if (!reply || typeof reply !== 'object') return null;
  const data = reply as Record<string, unknown>;
  if (typeof data.summary !== 'string' || !data.summary.trim()) return null;
  if (!Array.isArray(data.people)) return null;

  const entries = data.people.filter(
    (entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === 'object'
  );
  const guess = labelParts(chat.parts, data.speakers, lang);
  const turns = guess?.turns ?? chat.turns;
  const people = guess ? measure(turns) : chat.people;
  const nameOf = (entry: Record<string, unknown>) =>
    guess ? guess.label(entry.name) : string(entry.name);

  const merged = people.map((person) => {
    const entry =
      entries.find((entry) => simplify(nameOf(entry)) === simplify(person.name)) ??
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
    // Only an argument between people has a sentence worth saying another way
    moment: data.mood === 'tense' && people[0].name !== '' ? readMoment(data.moment, turns) : null,
    guessed: guess ? turns.map((turn) => `${turn.name}: ${turn.text}`).join('\n') : null,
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
