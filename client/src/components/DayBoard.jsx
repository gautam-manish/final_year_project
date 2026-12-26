import { Link } from 'react-router';
import { boardHours, positionOn } from '../dayBoard.js';
import { formatDay, formatTime } from '../format.js';
import { workOf } from '../jobs.js';

const RUNNING = 'border-brand bg-brand text-paper';
const EXPECTED = 'border-dashed border-brand bg-paper text-ink';
const BLOCKS = {
  DONE: { look: 'border-line bg-ground text-muted', word: 'done' },
  WORKED: { look: RUNNING, word: 'worked on, now paused' },
  RUNNING: { look: RUNNING, word: 'in progress' },
  ASSIGNED: { look: EXPECTED, word: 'about to start' },
  PAUSED: { look: EXPECTED, word: 'to be continued' },
  FORECAST: { look: EXPECTED, word: 'expected' },
};

// The working day as lanes: one row for each mechanic, the hours along the top.
// The server says what each block is. This component only turns times into positions.
export function DayBoard({ now, dayStart, dayEnd, mechanics }) {
  const board = boardHours({ now, dayStart, dayEnd, mechanics });
  const isOpen = new Date(now) >= board.start && new Date(now) <= board.end;

  return (
    <section aria-label="The day of each mechanic" className="border-y border-line bg-paper">
      <div className="overflow-x-auto">
        <div className="min-w-[46rem] pr-7">
          <div className="flex text-sm text-muted">
            <span className="w-40 shrink-0 px-4 py-2">{formatDay(board.start)}</span>
            <div className="relative flex-1">
              {board.hours.map((hour) => (
                <span key={hour} className="absolute top-2 -translate-x-1/2" style={{ left: `${positionOn(board, hour)}%` }}>{formatTime(hour)}</span>
              ))}
            </div>
          </div>
          {mechanics.map((mechanic) => (
            <div key={mechanic._id} className="flex border-t border-line">
              <div className="w-40 shrink-0 px-4 py-3">
                <p className="font-medium">{mechanic.name}</p>
                <p className={`text-sm ${mechanic.question ? 'text-amber' : 'text-muted'}`}>{stateOf(mechanic)}</p>
              </div>
              <div className="relative flex-1">
                {board.hours.map((hour) => (
                  <span key={hour} className="absolute inset-y-0 w-px bg-line" style={{ left: `${positionOn(board, hour)}%` }} />
                ))}
                {mechanic.lane.map((block) => <Block key={`${block.job._id} ${block.kind}`} block={block} board={board} now={now} />)}
                <Pause lane={mechanic.lane} board={board} />
                {isOpen && <span className="absolute inset-y-0 w-0.5 bg-ink" style={{ left: `${positionOn(board, now)}%` }} />}
              </div>
            </div>
          ))}
        </div>
      </div>
      <Legend />
    </section>
  );
}

function Block({ block: { job, kind, start, end }, board, now }) {
  const left = positionOn(board, start);
  const width = positionOn(board, end) - left;
  if (width <= 0) return null; // it lies outside the hours of the board

  const plate = job.vehicle.registrationNo;
  const words = `${plate}, ${workOf(job)}, ${BLOCKS[kind].word}, ${formatTime(start)} to ${formatTime(end)}`;
  return (
    <Link
      to={`/jobs/${job._id}`}
      title={words}
      aria-label={words}
      style={{ left: `${left}%`, width: `${width}%` }}
      className={`absolute top-3.5 flex h-9 items-center justify-center overflow-hidden rounded border font-condensed
        text-sm font-semibold whitespace-nowrap ${BLOCKS[kind].look}`}
    >
      {kind === 'RUNNING' && (
        // The work still to do is a little lighter than the work already done.
        <span className="absolute inset-y-0 right-0 bg-paper/15" style={{ width: `${((positionOn(board, end) - positionOn(board, now)) / width) * 100}%` }} />
      )}
      {labelFor(plate, width)}
    </Link>
  );
}

// A narrow block shows only the last four digits, as people in a garage call a vehicle.
function labelFor(plate, width) {
  if (width >= 13) return plate;
  return width >= 4 ? plate.slice(-4) : '';
}

// The pause of a long job: a thin band under the quick job that is done meanwhile.
function Pause({ lane, board }) {
  const before = lane.find((block) => block.kind === 'WORKED');
  const after = lane.find((block) => block.kind === 'PAUSED');
  if (!before || !after) return null;
  const left = positionOn(board, before.end);
  const width = positionOn(board, after.start) - left;
  return <span aria-hidden="true" className="absolute bottom-1 h-1.5 bg-amber" style={{ left: `${left}%`, width: `${width}%` }} />;
}

function stateOf({ onDuty, lane, question }) {
  if (question) return 'Asked to pause';
  if (lane.some((block) => block.kind === 'WORKED')) return 'Has a paused job';
  if (lane.some((block) => block.kind === 'RUNNING')) return 'Working';
  if (lane.some((block) => block.kind === 'ASSIGNED')) return 'About to start';
  return onDuty ? 'Free' : 'Off duty';
}

function Legend() {
  const items = [
    ['In progress', 'h-3 w-6 rounded-[2px] bg-brand'],
    ['Expected', 'h-3 w-6 rounded-[2px] border border-dashed border-brand'],
    ['Done', 'h-3 w-6 rounded-[2px] border border-edge bg-ground'],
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
