import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countPronouns } from '../lib/pronouns.ts';

const cases = [
  ['argument about planning',
    'Sara: I feel like I do all the planning. Omar: Sorry to interrupt, but I planned the last trip. Sara: Let me finish. You never ask me what I want. Omar: You are right, I should have asked.',
    7, 2, 3.5],
  ['friendly feedback',
    'Ali: Great job on the demo, you made it look easy. Mona: Thank you, your feedback helped me a lot.',
    1, 3, 1 / 3],
  ['short argument',
    'Sara: I feel like I do all the planning. Omar: Sorry to interrupt, but I planned the last trip. Sara: Let me finish. You never ask me what I want.',
    6, 1, 6],
  ['contractions with both apostrophe styles', "I'm sure you're right. I’ve seen you’ll win.", 2, 2, 1],
  ['words that only contain a pronoun', 'Mike met Amy in my youth, i.e. time flies.', 1, 0, null],
  ['speaker labels', 'Me: hello there\nYou: I agree with you', 1, 1, 1],
  ['no "you" at all', 'I like my job', 2, 0, null],
  ['no pronouns', 'Hello there', 0, 0, null],
  ['empty text', '', 0, 0, null],
];

for (const [name, text, iCount, youCount, iYouRatio] of cases) {
  test(name, () => {
    assert.deepEqual(countPronouns(text), { iCount, youCount, iYouRatio });
  });
}
