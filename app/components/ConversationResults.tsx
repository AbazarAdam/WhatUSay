import { ArrowDown } from 'lucide-react';
import InfoTip from '@/app/components/InfoTip';
import type { ConversationResult, Person } from '@/lib/conversation';
import type { Text } from '@/lib/text';

const personColor = (index: number) => `var(--person-${(index % 6) + 1})`;

export function ShareBar({ people }: { people: { name: string; share: number }[] }) {
  return (
    <div>
      <div className="flex h-4 gap-1" aria-hidden="true">
        {people.map(({ name, share }, i) =>
          share > 0 ? (
            <span
              key={name}
              className="min-w-1 rounded-sm first:rounded-s-full last:rounded-e-full"
              style={{ flexGrow: share, flexBasis: 0, backgroundColor: personColor(i) }}
            />
          ) : null
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
        {people.map(({ name, share }, i) => (
          <li key={name} className="flex items-baseline gap-2">
            <bdi>{name}</bdi>
            <span className="text-2xl font-semibold" style={{ color: personColor(i) }}>
              {share}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Metric({ label, tip, text, children }: { label: string; tip: string; text: Text; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3">
      <dt className="flex items-center text-muted">
        {label}
        <InfoTip label={text.about(label)}>{tip}</InfoTip>
      </dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

function PersonResult({ person, color, text }: { person: Person; color: string; text: Text }) {
  const labels = text.conversation;
  return (
    <li className="rounded-3xl border border-line bg-surface p-5">
      <h3 className="text-lg font-semibold" style={{ color }}>
        <bdi>{person.name || labels.writer}</bdi>
      </h3>
      {person.mood && <p dir="auto">{person.mood}</p>}

      <dl className="mt-4 space-y-3">
        <div>
          <Metric label={labels.aboutSelf} tip={labels.aboutSelfTip} text={text}>
            {person.aboutSelf === null ? (
              <span className="text-sm font-normal text-muted">{labels.unclear}</span>
            ) : (
              `${person.aboutSelf}%`
            )}
          </Metric>
          {person.aboutSelf !== null && (
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
              <div className="h-full rounded-full" style={{ width: `${person.aboutSelf}%`, backgroundColor: color }} />
            </div>
          )}
        </div>
        {person.interruptions !== null && (
          <Metric label={labels.cutIn} tip={labels.cutInTip} text={text}>
            {labels.times(person.interruptions)}
          </Metric>
        )}
      </dl>

      {person.tip && (
        <p className="mt-4 border-t border-line pt-4">
          <span className="block text-sm text-muted">{labels.nextTime}</span>
          <span dir="auto" className="block">
            {person.tip}
          </span>
        </p>
      )}
    </li>
  );
}

interface ConversationResultsProps {
  result: ConversationResult;
  text: Text;
  onShowLabels: (labelled: string) => void;
}

export default function ConversationResults({ result, text, onShowLabels }: ConversationResultsProps) {
  const labels = text.conversation;
  const { people, moment, guessed } = result;
  const hasNames = people[0].name !== '';
  const momentColor = personColor(Math.max(0, people.findIndex((person) => person.name === moment?.name)));

  return (
    <div className="space-y-8">
      <div>
        {result.kind && <p dir="auto" className="mb-1 text-sm text-muted">{result.kind}</p>}
        <p dir="auto" className="text-xl leading-relaxed">
          {result.summary}
        </p>
      </div>

      {guessed && (
        <div className="rounded-2xl bg-sunken px-5 py-4">
          <p>{labels.guessed}</p>
          <button type="button" onClick={() => onShowLabels(guessed)} className="button-text -ms-3 mt-1">
            {labels.showLabels}
          </button>
        </div>
      )}

      {/* A chat of only emojis has no words to compare */}
      {people.length > 1 && people.some((person) => person.share > 0) && (
        <section>
          <h2 className="mb-3 flex items-center font-semibold">
            {labels.talked}
            <InfoTip label={text.about(labels.talked)}>{labels.talkedTip}</InfoTip>
          </h2>
          <ShareBar people={people} />
        </section>
      )}

      {!hasNames && <p className="text-muted">{labels.noNames}</p>}

      <ul className={`grid gap-4 ${people.length > 1 ? 'sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2' : ''}`}>
        {people.map((person, i) => (
          <PersonResult key={person.name} person={person} color={personColor(i)} text={text} />
        ))}
      </ul>

      {moment && (
        <section>
          <h2 className="mb-3 font-semibold">{labels.moment}</h2>
          <p className="mb-1.5 text-sm text-muted">{labels.said(moment.name)}</p>
          <p dir="auto" className="bubble rounded-es-md border-2 bg-surface" style={{ borderColor: momentColor }}>
            {moment.original}
          </p>
          <ArrowDown className="mx-auto my-3 size-5 text-muted" aria-hidden="true" />
          <p className="mb-1.5 text-sm text-muted">{labels.couldSay}</p>
          <p dir="auto" className="bubble rounded-ee-md bg-brand text-on-brand">
            {moment.better}
          </p>
        </section>
      )}
    </div>
  );
}
