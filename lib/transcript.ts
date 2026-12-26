export interface Turn {
  name: string;
  text: string;
}

const WORD = "[\\p{L}][\\p{L}\\p{M}\\p{N}'’._-]*";
const EMOJI = '(?:\\s?[\\p{Extended_Pictographic}\\u200d\\ufe0f]+)?';
const NAME = `@?${WORD}(?: [\\p{L}\\p{N}][\\p{L}\\p{M}\\p{N}'’._-]*){0,2}${EMOJI}`;

const LINE_LABEL = new RegExp(`^\\s*(${NAME})\\s*:(?!//)\\s*(.*)$`, 'u');
const INLINE_LABEL = new RegExp(`(^|[.!?؟…]["'”’]?\\s+)(${WORD}(?: ${WORD})?)\\s*:\\s+`, 'gu');

// Chat apps put a time before each message:
// "[10:14 PM, 12/25/2026] Sara: hi" or "25/12/2026, 22:14 - Sara: hi"
const TIME_STAMP =
  /^\s*(?:\[(?=[^\]\n]*\p{Nd})[^\]\n]{4,40}\]\s*|\p{Nd}{1,4}[/.-]\p{Nd}{1,2}[/.-]\p{Nd}{1,4}[,،]?\s+\p{Nd}{1,2}:\p{Nd}{2}(?::\p{Nd}{2})?(?:\s*[\p{L}.]{1,5})?\s*[-–]\s*)/u;
const STAMPED_LABEL = /^([^:\n]{1,40}):\s*(.*)$/u;

// Telegram, Discord and Slack put the name and time on their own line:
// "Sara, [25.12.2026 22:14]", "sara — Today at 10:14 PM", "Sara  10:14 PM"
const HEADER =
  /^\s*(\S[^:\n]{0,39}?)(?:,\s*\[[^\]\n]*\p{Nd}[^\]\n]*\]:?|\s+—\s+[^\n]{0,24}\p{Nd}{1,2}:\p{Nd}{2}[^\n]{0,6}|(?:\s{2,}|\s+(?=\[))\[?\p{Nd}{1,2}:\p{Nd}{2}(?:\s*[\p{L}.]{1,4})?\]?)\s*$/u;

const INVISIBLE = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
const NOT_NAMES = new Set(['note', 'ps', 'p.s', 'subject', 're', 'fwd', 'from', 'to', 'date', 'ملاحظة', 'الموضوع']);
const NOT_SPEECH = /^<[^>]*>$/;

const isName = (name: string) => name.length <= 40 && !NOT_NAMES.has(name.toLowerCase());

function readLines(text: string): Turn[] {
  const turns: Turn[] = [];
  for (const line of text.split('\n')) {
    const header = line.match(HEADER);
    if (header && isName(header[1])) {
      turns.push({ name: header[1], text: '' });
      continue;
    }
    const stamp = line.match(TIME_STAMP);
    const label = stamp
      ? line.slice(stamp[0].length).match(STAMPED_LABEL)
      : line.match(LINE_LABEL);

    if (label && isName(label[1].trim())) {
      turns.push({ name: label[1].trim(), text: label[2].trim() });
    } else if (!stamp && line.trim() && turns.length > 0) {
      // A line without a name continues the message above it
      const last = turns[turns.length - 1];
      last.text = `${last.text}\n${line.trim()}`.trim();
    }
  }
  return turns;
}

function readInline(text: string): Turn[] {
  const labels = [...text.matchAll(INLINE_LABEL)].filter((match) => isName(match[2]));
  if (labels.length === 0 || labels[0].index !== 0) return [];
  return labels.map((match, i) => ({
    name: match[2],
    text: text
      .slice(match.index + match[0].length, labels[i + 1] ? labels[i + 1].index + 1 : undefined)
      .trim(),
  }));
}

const countNames = (turns: Turn[]) => new Set(turns.map((turn) => turn.name.toLowerCase())).size;

// Splits a pasted chat into who said what. Returns [] when there are no names.
export function parseTranscript(input: string): Turn[] {
  const text = input.replace(INVISIBLE, '').replace(/\r\n?/g, '\n').trim();
  const lines = readLines(text);
  const inline = countNames(lines) < 2 ? readInline(text) : [];
  const turns = countNames(inline) > countNames(lines) ? inline : lines;

  // One "name" used once is more likely a heading, such as "Reminder: ..."
  if (turns.length < 2) return [];

  const names = new Map<string, string>();
  return turns
    .filter((turn) => turn.text && !NOT_SPEECH.test(turn.text))
    .map((turn) => {
      const key = turn.name.toLowerCase();
      if (!names.has(key)) names.set(key, turn.name);
      return { name: names.get(key)!, text: turn.text };
    });
}

// Adds recorded speech, starting a new line only when the speaker changes
export function appendSpeech(text: string, name: string, speech: string) {
  const lines = text.trimEnd().split('\n');
  if (lines[lines.length - 1].startsWith(`${name}:`)) return `${text.trimEnd()} ${speech}`;
  return `${text.trimEnd()}\n${name}: ${speech}`.trimStart();
}
