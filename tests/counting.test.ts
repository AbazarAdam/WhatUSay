import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aboutSelfPercent, countPronouns } from '../lib/pronouns';
import { countWords, toPercentages } from '../lib/words';

const pronouns: [string, string, number, number][] = [
  ['contractions with both apostrophes', "I'm sure you're right. I’ve seen you’ll win.", 2, 2],
  ['words that only contain a pronoun', 'Mike met Amy in my youth, i.e. time flies.', 1, 0],
  ['Arabic', 'أنا تعبت وعندي شغل، وأنت ما سألتني عن رأيي. هذا لك', 3, 2],
  ['Arabic with vowel marks', 'أَنَا مَعَكَ', 1, 1],
  ['Arabic words that only look close', 'يعني البنك والملك في وانيت', 0, 0],
  ['teen texting', 'im so done w u, ur always late lol', 1, 2],
  ['Arabizi', '7abibi ana ta3ban w enta mo hon', 1, 1],
  ['no pronouns', 'Hello there', 0, 0],
];
for (const [name, text, self, other] of pronouns) {
  test(`pronouns: ${name}`, () => assert.deepEqual(countPronouns(text), { self, other }));
}

test('about self is a percentage', () => assert.equal(aboutSelfPercent('I know my job. You know me.'), 75));
test('about self is unknown with too few words', () => assert.equal(aboutSelfPercent('I agree with you'), null));

test('percentages always add up to 100', () => {
  assert.deepEqual(toPercentages([1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(toPercentages([0, 0]), [0, 0]);
  assert.deepEqual(toPercentages([5]), [100]);
});
test('counts words in both languages', () => {
  assert.equal(countWords("Don't stop, it's 5 o'clock"), 5);
  assert.equal(countWords('كيف حالُك اليوم؟'), 3);
});
