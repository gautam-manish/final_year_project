import { useState } from 'react';
import { z } from 'zod';
import { api } from '../api/client.js';
import { BarChart } from '../components/BarChart.jsx';
import { Button } from '../components/Button.jsx';
import { ChoiceButtons } from '../components/ChoiceButtons.jsx';
import { Field } from '../components/Field.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { Table } from '../components/Table.jsx';
import { downloadFile, MEASURES, shownValue, toCsv } from '../comparison.js';
import { wholeNumber } from '../forms/fields.js';
import { useForm } from '../hooks/useForm.js';

const LOADS = [
  [0.7, '70% busy'],
  [0.85, '85% busy'],
  [0.95, '95% busy'],
];
const OURS = 'HRRN_INTERRUPT';
const SHORT_NAMES = { FCFS: 'FCFS', SJF: 'SJF', HRRN: 'HRRN', HRRN_INTERRUPT: 'HRRN, pauses' };
// All algorithms keep the mechanics equally busy, so that measure needs no chart.
const TIME_MEASURES = MEASURES.filter((measure) => measure.unit === 'min');
const comparisonSchema = z.object({ load: z.number(), runs: wholeNumber({ min: 50, max: 500 }) });

export function ComparisonPage() {
  const [comparison, setComparison] = useState(null);
  const form = useForm(comparisonSchema, { load: 0.85, runs: '50' }, async (choice) => {
    setComparison(await api.post('/simulations', choice));
  });

  return (
    <>
      <PageHeader title="Algorithm comparison" />
      <p className="mb-6 max-w-2xl">
        Four ways to choose the next job get exactly the same simulated weeks: two mechanics, five
        working days, jobs that arrive at random. The numbers are averages over all weeks.
      </p>
      <form
        onSubmit={form.submit}
        noValidate
        className="flex flex-wrap items-start gap-x-8 gap-y-5 border-y border-line bg-paper px-4 py-5"
      >
        <ChoiceButtons
          label="How busy are the mechanics?"
          choices={LOADS}
          value={form.values.load}
          onChange={(load) => form.set('load', load)}
        />
        <Field label="Simulated weeks" unit="weeks" inputMode="numeric" {...form.bind('runs')} />
        <Button type="submit" look="main" className="h-10 self-end" busy={form.saving}>
          Compare
        </Button>
        {form.message && (
          <p role="alert" className="w-full text-danger">
            {form.message}
          </p>
        )}
      </form>
      {comparison && <Results comparison={comparison} />}
    </>
  );
}

function Results({ comparison }) {
  const { load, runs, results } = comparison;
  const percent = Math.round(load * 100);
  const columns = [
    {
      title: 'Measure',
      cell: (measure) => (
        <>
          {measure.name} <span className="text-muted">({measure.unit})</span>
        </>
      ),
    },
    ...results.map((result) => ({
      title: result.name,
      right: true,
      cell: (measure) => <Value measure={measure} result={result} results={results} />,
    })),
  ];

  return (
    <section aria-label="Results" className="mt-8">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-lg font-semibold">
          {runs} weeks with mechanics {percent}% busy
        </h2>
        <Button
          onClick={() =>
            downloadFile(`comparison-${percent}-busy-${runs}-weeks.csv`, toCsv(comparison))
          }
        >
          Download as CSV
        </Button>
      </div>
      <Table
        label="Results"
        columns={columns}
        rows={MEASURES.map((measure) => ({ ...measure, _id: measure.key }))}
      />
      <p className="mt-2 text-sm text-muted">
        The shortest time in each line is bold. FCFS means First Come First Served, SJF Shortest Job
        First.
      </p>
      <p className="mt-2 max-w-3xl text-sm text-muted">
        The mechanics end up less busy than the chosen {percent}%, because the garage starts each
        week empty and some work is still left when the week ends.
      </p>

      <h2 className="mt-8 mb-4 text-lg font-semibold">The times as bars</h2>
      <div className="grid gap-x-10 gap-y-8 border-y border-line bg-paper px-4 py-6 md:grid-cols-2 xl:grid-cols-3">
        {TIME_MEASURES.map((measure) => (
          <BarChart
            key={measure.key}
            title={measure.name}
            unit={measure.unit}
            rows={results.map((result) => ({
              name: SHORT_NAMES[result.algorithm],
              value: shownValue(measure, result),
              highlighted: result.algorithm === OURS,
            }))}
          />
        ))}
      </div>
    </section>
  );
}

function Value({ measure, result, results }) {
  const value = shownValue(measure, result);
  const isBest =
    measure.unit === 'min' &&
    value === Math.min(...results.map((other) => shownValue(measure, other)));
  return isBest ? <strong className="font-semibold">{value}</strong> : value;
}
