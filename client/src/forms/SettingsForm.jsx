import { z } from 'zod';
import { ErrorText } from '../components/ErrorText.jsx';
import { CheckBox, Field } from '../components/Field.jsx';
import { FormActions } from '../components/FormActions.jsx';
import { useForm } from '../hooks/useForm.js';
import { moneyInPaisa, paisaToInput, wholeNumber } from './fields.js';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// The settings measured in minutes: [name, words, what it does].
const INTERRUPTION_MINUTES = [
  ['quickJobMax', 'A quick job takes at most', 'Only quick jobs may interrupt a long one.'],
  ['longJobMin', 'A long job takes at least', 'Only long jobs can be interrupted.'],
  [
    'minWorkGap',
    'Work before the first or next interruption',
    'Counted from starting or going back to the long job.',
  ],
  [
    'freeSoon',
    'Do not interrupt if someone is free within',
    'The quick job waits for that mechanic instead.',
  ],
  [
    'changeover',
    'Time lost by stopping and starting again',
    'Counted against the pause that is allowed.',
  ],
  [
    'promptExpiry',
    'A question to a mechanic stays open for',
    'Without an answer it counts as “not safe to stop”.',
  ],
  [
    'declineCooldown',
    'After “not safe to stop”, ask again after',
    'The mechanic is left alone for this long.',
  ],
];
const ESTIMATE_MINUTES = [
  ['quoteBuffer', 'Added to the later ready time', 'Makes the range told to customers safer.'],
  [
    'overrunFloor',
    'Left on a job that runs over its estimate',
    'The forecast assumes at least this much.',
  ],
  ['diagnosisMinutes', 'Length of a diagnosis', 'The same for every vehicle.'],
];

const NEVER_ZERO = ['quickJobMax', 'longJobMin', 'promptExpiry', 'diagnosisMinutes'];
const minutes = Object.fromEntries(
  [...INTERRUPTION_MINUTES, ...ESTIMATE_MINUTES].map(([name]) => [
    name,
    wholeNumber({ min: NEVER_ZERO.includes(name) ? 1 : 0, max: 600 }),
  ]),
);
const percentToShare = wholeNumber({ max: 100 }).transform((percent) => percent / 100);

const settingsSchema = z
  .object({
    ...minutes,
    interruptionBudgetPct: percentToShare,
    learningRate: percentToShare,
    diagnosisPrice: moneyInPaisa,
    openTime: z.iso.time({ precision: -1, error: 'Choose a time' }),
    closeTime: z.iso.time({ precision: -1, error: 'Choose a time' }),
    closedDays: z.array(z.string()).max(6, 'The garage must open on at least one day'),
  })
  .refine((settings) => settings.openTime < settings.closeTime, {
    path: ['closeTime'],
    message: 'Closing must be later than opening',
  })
  .refine((settings) => settings.quickJobMax < settings.longJobMin, {
    path: ['longJobMin'],
    message: 'A long job must be longer than a quick one',
  });

export function SettingsForm({ settings, onSave }) {
  const form = useForm(settingsSchema, toInputs(settings), onSave);
  const { closedDays } = form.values;

  function toggleDay(day) {
    form.set(
      'closedDays',
      closedDays.includes(day) ? closedDays.filter((one) => one !== day) : [...closedDays, day],
    );
  }

  return (
    <form onSubmit={form.submit} noValidate>
      <Section
        title="Working hours"
        note="Nights and closed days never count as waiting or working time."
      >
        <Field label="Opens at" type="time" {...form.bind('openTime')} />
        <Field label="Closes at" type="time" {...form.bind('closeTime')} />
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 font-medium">Closed on</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {WEEKDAYS.map((day) => (
              <CheckBox
                key={day}
                label={day}
                checked={closedDays.includes(day)}
                onChange={() => toggleDay(day)}
              />
            ))}
          </div>
          {form.errors.closedDays && <ErrorText>{form.errors.closedDays}</ErrorText>}
        </fieldset>
      </Section>
      <Section
        title="Interrupting a long job"
        note="When a mechanic may be asked to pause a long repair for a quick job."
      >
        <Field
          label="A long job may be paused for"
          unit="% of its estimate"
          hint="This limit protects the customer of the long job."
          inputMode="numeric"
          {...form.bind('interruptionBudgetPct')}
        />
        {INTERRUPTION_MINUTES.map((setting) => (
          <MinutesField key={setting[0]} setting={setting} form={form} />
        ))}
      </Section>
      <Section
        title="Ready times and estimates"
        note="How long work is expected to take, and what customers are told."
      >
        {ESTIMATE_MINUTES.map((setting) => (
          <MinutesField key={setting[0]} setting={setting} form={form} />
        ))}
        <Field
          label="Weight of the newest job"
          unit="%"
          hint="How fast a catalogue time follows what jobs really took."
          inputMode="numeric"
          {...form.bind('learningRate')}
        />
        <Field
          label="Price of a diagnosis"
          before="Rs"
          hint="Copied to each new diagnosis."
          inputMode="decimal"
          {...form.bind('diagnosisPrice')}
        />
      </Section>
      <div className="border-t border-line">
        <FormActions form={form} saveLabel="Save settings" />
      </div>
    </form>
  );
}

function Section({ title, note, children }) {
  return (
    <section className="grid gap-x-10 gap-y-5 border-t border-line py-7 lg:grid-cols-[15rem_1fr]">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-muted">{note}</p>
      </div>
      <div className="grid content-start gap-x-8 gap-y-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function MinutesField({ setting: [name, label, hint], form }) {
  return (
    <Field label={label} hint={hint} unit="minutes" inputMode="numeric" {...form.bind(name)} />
  );
}

function toInputs(settings) {
  return {
    ...settings,
    interruptionBudgetPct: Math.round(settings.interruptionBudgetPct * 100),
    diagnosisPrice: paisaToInput(settings.diagnosisPrice),
    learningRate: Math.round(settings.learningRate * 100),
  };
}
