import { normalizeArabic } from './words';

const SELF = new Set([
  'i', 'me', 'my', 'mine', 'myself',
  // Texting: "im", "imma", and Arabic in Latin letters ("ana")
  'im', 'ive', 'imma', 'ana', 'ane',
  'انا', 'اني', 'انني', 'لي', 'عندي', 'معي', 'مني', 'عني', 'نفسي', 'بنفسي', 'رايي',
]);

const OTHER = new Set([
  'you', 'your', 'yours', 'yourself', 'yourselves',
  'u', 'ur', 'urs', 'youre', 'youve', 'yall', 'enta', 'enti', 'inta', 'inti', 'ento',
  'انت', 'انتي', 'انتم', 'انتو', 'انتوا', 'انك', 'انكم', 'لك', 'لكم', 'عندك', 'عندكم',
  'معك', 'معكم', 'منك', 'منكم', 'عنك', 'عليك', 'اليك', 'نفسك', 'بنفسك', 'رايك',
]);

// Fewer words than this say nothing useful about a person
const MIN_WORDS = 3;

export function countPronouns(text: string) {
  let self = 0;
  let other = 0;
  const cleaned = normalizeArabic(text).replace(/\bi\.e\./gi, ' ');

  // Whole words only. "I'm" and "you're" count as "I" and "you".
  for (const [, raw] of cleaned.matchAll(/(\p{L}+)(?:['’]\p{L}+)?/gu)) {
    const word = raw.toLowerCase();
    // Arabic joins "and" (و) and "so" (ف) to the next word
    const base = word.replace(/^[وف](?=\p{Script=Arabic}{2})/u, '');
    if (SELF.has(word) || SELF.has(base)) self++;
    else if (OTHER.has(word) || OTHER.has(base)) other++;
  }
  return { self, other };
}

// How much of the "me and you" talk is about the speaker, or null if unclear
export function aboutSelfPercent(text: string) {
  const { self, other } = countPronouns(text);
  const total = self + other;
  return total < MIN_WORDS ? null : Math.round((self / total) * 100);
}
