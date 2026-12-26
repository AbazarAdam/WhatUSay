import { normalizeArabic, toLatinDigits } from './words';

const LINK = /(?:https?:\/\/|www\.)[^\s<>"]+|[\w.+-]+@[\w-]+\.[\w.-]+/gi;
const NUMBER = /\d+(?:[.,:/-]\d+)*/g;
const UNIT = /^(?:am|pm|st|nd|rd|th|k|m|h|hr|hrs|min|mins|kg|km|cm|gb|qr|sr|rm|usd|x)$/i;

// Texting uses digits as letters: "7abibi", "ta3ban", "gr8", "b4", "2day"
function isLetterDigit(text: string, start: number, value: string) {
  if (/\p{L}/u.test(text[start - 1] ?? '')) return value.length < 2;
  const suffix = text.slice(start + value.length).match(/^\p{L}+/u)?.[0];
  return value.length < 2 && suffix !== undefined && !UNIT.test(suffix);
}

// "3 days" and "three days" are the same fact
const NUMBER_WORDS = [
  ['one', 'واحد', 'واحدة'],
  ['two', 'اثنان', 'اثنين', 'يومين', 'يومان', 'مرتين', 'مرتان', 'ساعتين'],
  ['three', 'ثلاثة', 'ثلاث'],
  ['four', 'اربعة', 'اربع'],
  ['five', 'خمسة', 'خمس'],
  ['six', 'ستة', 'ست'],
  ['seven', 'سبعة', 'سبع'],
  ['eight', 'ثمانية', 'ثماني', 'ثمان'],
  ['nine', 'تسعة', 'تسع'],
  ['ten', 'عشرة', 'عشر'],
];

function spelledNumbers(text: string) {
  const words = new Set(normalizeArabic(text.toLowerCase()).match(/\p{L}+/gu));
  return NUMBER_WORDS.flatMap((forms, i) => (forms.some((form) => words.has(form)) ? [String(i + 1)] : []));
}

const cleanLink = (link: string) => link.replace(/[.,;:!?)]+$/, '');

// "05:00" and "5" are the same time, "1,000" and "1000" the same amount
const numberParts = (value: string) =>
  value
    .replace(/,(?=\d{3})/g, '')
    .split(/[.,:/-]/)
    .map((part) => part.replace(/^0+(?=\d)/, ''))
    .filter((part) => part !== '0');

function readFacts(text: string) {
  const latin = toLatinDigits(text).replace(/٬/g, ',').replace(/٫/g, '.');
  const links = (latin.match(LINK) ?? []).map(cleanLink);
  const plain = latin.replace(LINK, ' ');
  const numbers = [...plain.matchAll(NUMBER)]
    .filter((match) => !isLetterDigit(plain, match.index, match[0]))
    .map((match) => match[0]);
  return { links, numbers, parts: new Set([...numbers.flatMap(numberParts), ...spelledNumbers(plain)]) };
}

type Facts = ReturnType<typeof readFacts>;

function notIn(source: Facts, target: Facts) {
  const numbers = source.numbers.filter((n) => numberParts(n).some((part) => !target.parts.has(part)));
  const links = source.links.filter((link) => !target.links.includes(link));
  return [...new Set([...numbers, ...links])];
}

// Links in an AI answer that nobody wrote can lead people to a harmful site
export function hasNewLink(source: string, answers: string[]) {
  const known = readFacts(source).links;
  return answers.some((answer) => readFacts(answer).links.some((link) => !known.includes(link)));
}

// A rewrite must not lose or invent numbers, dates or links
export function compareFacts(original: string, rewrite: string) {
  const before = readFacts(original);
  const after = readFacts(rewrite);
  return { missing: notIn(before, after), added: notIn(after, before) };
}
