import { Link } from 'react-router';
import { formatDay, formatTime } from '../format.js';
import { workOf } from '../jobs.js';

const HOUR = 60 * 60 * 1000;
const BAR_LOOKS = {
  DONE: 'border-line bg-ground text-muted',
  WORK: 'border-brand bg-brand text-paper',
  FORECAST: 'border-dashed border-brand bg-paper text-ink',
};
const BAR_WORDS = { DONE: 'done', WORK: 'worked on', FORECAST: 'expected', PAUSE: 'paused' };

// The working day as lanes: one row for each mechanic, the hours along the top.
// The server says what each bar is. This component only turns times into positions.
export function DayBoard({ now, dayStart, dayEnd, mechanics }) {
  const start = new Date(dayStart).getTime();
  const length = new Date(dayEnd).getTime() - start;
  const positionOf = (time) => ((new Date(time).getTime() - start) / length) * 100;
  const nowPosition = positionOf(now);
  const isOpen = nowPosition >= 0 && nowPosition <= 100;

  return (
    <section aria-label={`The day of each mechanic, ${formatDay(dayStart)}`} className="border-y border-line bg-paper">
      <div className="overflow-x-auto">
        <div className="min-w-[46rem] pr-6">
          <div className="flex text-sm text-muted">
            <span className="w-36 shrink-0 px-4 py-2">{formatDay(dayStart)}</span>
            <div className="relative flex-1">
              {hoursBetween(start, start + length).map((hour) => (
                <span key={hour} className="absolute top-2 -translate-x-1/2" style={{ left: `${positionOf(hour)}%` }}>{formatTime(hour)}</span>
              ))}
            </div>
          </div>
          {mechanics.map((mechanic) => (
            <div key={mechanic._id} className="flex border-t border-line">
              <div className="w-36 shrink-0 px-4 py-3">
                <p className="font-medium">{mechanic.name}</p>
                <p className="text-sm text-muted">{stateOf(mechanic)}</p>
              </div>
              <div className="relative flex-1">
                {hoursBetween(start, start + length).map((hour) => (
                  <span key={hour} className="absolute inset-y-0 w-px bg-line" style={{ left: `${positionOf(hour)}%` }} />
                ))}
                {mechanic.bars.map((bar) => <Bar key={`${bar.job._id} ${bar.from}`} bar={bar} positionOf={positionOf} />)}
                {isOpen && <span className="absolute inset-y-0 w-0.5 bg-ink" style={{ left: `${nowPosition}%` }} />}
              </div>
            </div>
          ))}
        </div>
      </div>
      <Legend />
    </section>
  );
}

function Bar({ bar: { job, kind, from, to }, positionOf }) {
  const left = Math.max(0, positionOf(from));
  const width = Math.min(100, positionOf(to)) - left;
  const plate = job.vehicle.registrationNo;
  const words = `${plate}, ${workOf(job)}, ${BAR_WORDS[kind]} ${formatTime(from)} to ${formatTime(to)}`;
  const place = { left: `${left}%`, width: `${width}%` };

  // A pause lies as a thin band under the quick job that is done meanwhile.
  if (kind === 'PAUSE') {
    return <span title={words} role="img" aria-label={words} className="absolute bottom-1 h-1.5 bg-amber" style={place} />;
  }
  return (
    <Link
      to={`/jobs/${job._id}`}
      title={words}
      aria-label={words}
      style={place}
      className={`absolute top-3.5 flex h-9 items-center justify-center overflow-hidden rounded border font-condensed
        text-sm font-semibold whitespace-nowrap ${BAR_LOOKS[kind]}`}
    >
      {labelFor(plate, width)}
    </Link>
  );
}

// A narrow bar shows only the last four digits, as people in a garage call a vehicle.
function labelFor(plate, width) {
  if (width >= 13) return plate;
  return width >= 4 ? plate.slice(-4) : '';
}

function stateOf({ onDuty, current, paused }) {
  if (!onDuty) return 'Off duty';
  if (current?.status === 'ASSIGNED') return 'About to start';
  if (current) return paused ? 'Working, one paused' : 'Working';
  return paused ? 'Must resume a job' : 'Free';
}

function hoursBetween(start, end) {
  const hours = [];
  for (let hour = start; hour <= end; hour += HOUR) hours.push(hour);
  return hours;
}

function Legend() {
  const items = [
    ['Working', 'h-3 w-6 rounded-[2px] bg-brand'],
    ['Expected', 'h-3 w-6 rounded-[2px] border border-dashed border-brand'],
    ['Done', 'h-3 w-6 rounded-[2px] border border-line bg-ground'],
    ['Paused', 'h-1.5 w-6 bg-amber'],
    ['Now', 'h-3.5 w-0.5 bg-ink'],
  ];
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line px-4 py-2 text-sm text-muted">
      {items.map(([word, look]) => (
        <li key={word} className="flex items-center gap-2"><span aria-hidden="true" className={look} />{word}</li>
      ))}
    </ul>
  );
}
