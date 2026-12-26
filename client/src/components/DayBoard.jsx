import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { boardHours, positionOn } from '../dayBoard.js';
import { formatDay, formatTime } from '../format.js';
import { workOf } from '../jobs.js';

const BARS = {
  DONE: { look: 'border-edge bg-ground text-muted', word: 'done' },
  WORK: { look: 'border-brand bg-brand text-paper', word: 'worked on' },
  FORECAST: { look: 'border-dashed border-brand bg-paper text-ink', word: 'expected' },
  PAUSE: { word: 'paused' },
};

// The names stay in place while the hours move under them.
const NAME_CELL = 'sticky left-0 z-10 w-32 shrink-0 bg-paper px-4 md:w-40';

// The working day as lanes: one row for each mechanic, the hours along the top.
// The server says what each bar is. This component only turns times into positions.
export function DayBoard({ now, dayStart, dayEnd, mechanics }) {
  const board = boardHours({ now, dayStart, dayEnd, mechanics });
  const isOpen = new Date(now) >= board.start && new Date(now) <= board.end;
  const nowLine = useRef(null);

  // On a phone the day is wider than the screen. Begin at the present, not at the morning.
  useEffect(() => {
    nowLine.current?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, []);

  return (
    <section aria-label="The day of each mechanic" className="border-y border-line bg-paper">
      <div className="overflow-x-auto">
        <div className="min-w-[46rem] pr-4">
          <div className="flex text-sm text-muted">
            <span className={`${NAME_CELL} py-2`}>{formatDay(board.start)}</span>
            <div className="relative flex-1">
              {board.hours
                .filter((hour) => hour < board.end)
                .map((hour) => (
                  <span
                    key={hour}
                    className="absolute top-2 pl-1"
                    style={{ left: `${positionOn(board, hour)}%` }}
                  >
                    {formatTime(hour)}
                  </span>
                ))}
            </div>
          </div>
          {mechanics.map((mechanic) => (
            <div key={mechanic._id} className="flex border-t border-line">
              <div className={`${NAME_CELL} py-3`}>
                <p className="font-medium">{mechanic.name}</p>
                <JobInHand mechanic={mechanic} />
                <p className="text-sm text-muted">{stateOf(mechanic)}</p>
              </div>
              <div className="relative flex-1">
                {board.hours.map((hour) => (
                  <span
                    key={hour}
                    className="absolute inset-y-0 w-px bg-line"
                    style={{ left: `${positionOn(board, hour)}%` }}
                  />
                ))}
                {mechanic.bars.map((bar) => (
                  <Bar key={`${bar.job._id} ${bar.kind} ${bar.from}`} bar={bar} board={board} />
                ))}
                {isOpen && (
                  <span
                    ref={nowLine}
                    className="absolute inset-y-0 w-0.5 bg-ink"
                    style={{ left: `${positionOn(board, now)}%` }}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      <Legend />
    </section>
  );
}

function Bar({ bar: { job, kind, from, to }, board }) {
  const left = positionOn(board, from);
  const width = positionOn(board, to) - left;
  if (width <= 0) return null; // it lies outside the hours of the board

  const plate = job.vehicle.registrationNo;
  const words = `${plate}, ${workOf(job)}, ${BARS[kind].word} ${formatTime(from)} to ${formatTime(to)}`;
  const place = { left: `${left}%`, width: `${width}%` };

  // A pause is a thin band under the quick job that is done meanwhile.
  if (kind === 'PAUSE') {
    return (
      <span
        role="img"
        aria-label={words}
        title={words}
        className="absolute top-14 h-1.5 bg-amber"
        style={place}
      />
    );
  }
  return (
    <Link
      to={`/jobs/${job._id}`}
      title={words}
      aria-label={words}
      style={place}
      className={`absolute top-3.5 flex h-9 items-center justify-center overflow-hidden rounded border font-condensed
        text-sm font-semibold whitespace-nowrap ${BARS[kind].look}`}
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

// A bar can be too narrow for its number, so the vehicle also stands under the name.
function JobInHand({ mechanic: { current, paused } }) {
  const job = current ?? paused;
  if (!job) return null;
  return (
    <Link to={`/jobs/${job._id}`} className="link font-condensed font-semibold">
      {job.vehicle.registrationNo}
    </Link>
  );
}

function stateOf({ onDuty, current, paused }) {
  if (current?.status === 'ASSIGNED') return 'About to start';
  if (current) return paused ? 'Working, one paused' : 'Working';
  if (paused) return 'Must resume a job';
  return onDuty ? 'Free' : 'Off duty';
}

function Legend() {
  const items = [
    ['Work', 'h-3 w-6 rounded-[2px] bg-brand'],
    ['Expected', 'h-3 w-6 rounded-[2px] border border-dashed border-brand'],
    ['Done', 'h-3 w-6 rounded-[2px] border border-edge bg-ground'],
    ['Paused', 'h-1.5 w-6 bg-amber'],
    ['Now', 'h-3.5 w-0.5 bg-ink'],
  ];
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line px-4 py-2 text-sm text-muted">
      {items.map(([word, look]) => (
        <li key={word} className="flex items-center gap-2">
          <span aria-hidden="true" className={look} />
          {word}
        </li>
      ))}
    </ul>
  );
}
