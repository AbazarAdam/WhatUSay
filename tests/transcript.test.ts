import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appendSpeech, parseTranscript } from '../lib/transcript';

const show = (text: string) => parseTranscript(text).map((turn) => `${turn.name}|${turn.text}`);

test('one line per person', () =>
  assert.deepEqual(show('Sara: Hi\nOmar: Hello\nsara: Bye'), ['Sara|Hi', 'Omar|Hello', 'Sara|Bye']));

test('several people on one line', () =>
  assert.deepEqual(show('Ali: Great job. You did it! Mona: Thank you.'), ['Ali|Great job. You did it!', 'Mona|Thank you.']));

test('Arabic names', () =>
  assert.deepEqual(show('سارة: مرحبا\nعمر: أهلاً'), ['سارة|مرحبا', 'عمر|أهلاً']));

test('copied WhatsApp messages', () =>
  assert.deepEqual(show('[10:14 PM, 12/25/2026] Sara A.: Are you in?\n[10:15 PM, 12/25/2026] +974 5555 0000: Yes'), [
    'Sara A.|Are you in?',
    '+974 5555 0000|Yes',
  ]));

test('exported WhatsApp chat', () =>
  assert.deepEqual(
    show('25/12/2026, 22:14 - Messages are encrypted\n25/12/2026, 22:14 - Sara: Hi\nstill me\n12/25/26, 10:15 PM - Omar: <Media omitted>\n٢٥/١٢/٢٠٢٦، ١٠:١٦ م - Omar: Ok'),
    ['Sara|Hi\nstill me', 'Omar|Ok']
  ));

test('text without names', () => {
  assert.deepEqual(show('I was late again and my boss was angry.'), []);
  assert.deepEqual(show('See https://example.com at 10:30'), []);
  assert.deepEqual(show('Note: bring food'), []);
});

const formats: [string, string][] = [
  ['Telegram', 'Sara, [25.12.2026 22:14]\nHi\n\nOmar, [25.12.2026 22:15]\nHello'],
  ['Discord', 'Sara — Today at 10:14 PM\nHi\nOmar — 25/12/2026 10:15 PM\nHello'],
  ['Slack', 'Sara  10:14 PM\nHi\nOmar  [10:15 PM]\nHello'],
  ['iPhone WhatsApp export', '[25/12/2026, 10:14:33 PM] Sara: Hi\n\u200e[25/12/2026, 10:15:00 PM] Omar: Hello'],
  ['usernames and spaces', ' Sara : Hi\n Omar: Hello'],
];
for (const [name, text] of formats) {
  test(`reads ${name}`, () => assert.deepEqual(show(text), ['Sara|Hi', 'Omar|Hello']));
}

test('names with emojis, dots and @', () =>
  assert.deepEqual(show('Sara ❤️: yo\n@omar_99: wsg'), ['Sara ❤️|yo', '@omar_99|wsg']));

test('a heading is not a person', () => {
  assert.deepEqual(show('Reminder: the meeting is at 5'), []);
  assert.deepEqual(show('Meeting at 10:30\nBring your laptop'), []);
});

test('stays fast on hostile input', () => {
  const inputs = ['a '.repeat(2000), 'a'.repeat(4000), '. a'.repeat(1300), '['.repeat(4000), 'a:'.repeat(2000), ' '.repeat(4000), '1/1/1 '.repeat(600), 'a — '.repeat(1000)];
  const start = performance.now();
  inputs.forEach(parseTranscript);
  assert.ok(performance.now() - start < 500);
});

test('recorded speech starts a new line when the speaker changes', () => {
  let text = appendSpeech('', 'Person 1', 'hello');
  text = appendSpeech(text, 'Person 1', 'again');
  text = appendSpeech(text, 'Person 2', 'hi');
  assert.equal(text, 'Person 1: hello again\nPerson 2: hi');
});
