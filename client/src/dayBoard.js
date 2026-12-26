const HOUR = 60 * 60 * 1000;
const FEWEST_HOURS = 5;
const MOST_HOURS = 10;

// Which hours the day board shows. A normal working day fits as a whole. If the garage is open
// longer, only the hours around the bars are shown, so that the bars stay wide enough to read.
export function boardHours({ now, dayStart, dayEnd, mechanics }) {
  const opens = new Date(dayStart).getTime();
  const closes = new Date(dayEnd).getTime();
  if (closes - opens <= MOST_HOURS * HOUR) return withHours(opens, closes);

  const bars = mechanics.flatMap((mechanic) => mechanic.bars);
  const timesOf = (side) =>
    [now, ...bars.map((bar) => bar[side])].map((time) => new Date(time).getTime());
  const earliest = Math.max(opens, Math.min(...timesOf('from')));
  const start = opens + Math.floor((earliest - opens) / HOUR) * HOUR;
  const needed = Math.ceil((Math.max(...timesOf('to')) - start) / HOUR);
  return withHours(start, start + Math.min(MOST_HOURS, Math.max(FEWEST_HOURS, needed)) * HOUR);
}

function withHours(start, end) {
  const hours = [];
  for (let hour = start; hour <= end; hour += HOUR) hours.push(hour);
  return { start, end, hours };
}

// Where a time lies on the board, from 0 to 100 percent.
export function positionOn({ start, end }, time) {
  const position = ((new Date(time).getTime() - start) / (end - start)) * 100;
  return Math.min(100, Math.max(0, position));
}
