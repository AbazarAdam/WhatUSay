const I_WORDS = new Set(['i', 'me', 'my', 'mine', 'myself']);
const YOU_WORDS = new Set(['you', 'your', 'yours', 'yourself', 'yourselves']);

export interface PronounCount {
  iCount: number;
  youCount: number;
  // null when nobody says "you", because dividing by zero has no answer
  iYouRatio: number | null;
}

export function countPronouns(text: string): PronounCount {
  const cleaned = text
    // Speaker names in pasted chats, such as "Me:" or "You:", are not speech
    .replace(/(^|[\n.!?])[ \t]*(?:me|you)[ \t]*:/gi, '$1 ')
    .replace(/\bi\.e\./gi, ' ');

  let iCount = 0;
  let youCount = 0;

  // Whole words only. "I'm" and "you're" count as "I" and "you".
  for (const [, word] of cleaned.matchAll(/(\p{L}+)(?:['’]\p{L}+)?/gu)) {
    const lower = word.toLowerCase();
    if (I_WORDS.has(lower)) iCount++;
    else if (YOU_WORDS.has(lower)) youCount++;
  }

  return { iCount, youCount, iYouRatio: youCount === 0 ? null : iCount / youCount };
}
