const HOUR = 60 * 60 * 1000;
const MOST_HOURS = 10;
// On a long day at least this many hours after the present stay visible.
const HOURS_AHEAD = 3;

// Which hours the day board shows. A normal working day fits as a whole. If the garage is open
// longer, ten hours are shown, so that the bars stay wide enough to read. They begin with the
// first bar, or later if the present would otherwise fall off the board.
export function boardHours({ now, dayStart, dayEnd, mechanics }) {
  const opens = new Date(dayStart).getTime();
  const closes = new Date(dayEnd).getTime();
  const hoursOpen = Math.ceil((closes - opens) / HOUR);
  if (hoursOpen <= MOST_HOURS) return withHours(opens, closes);

  const hourOf = (time) => Math.floor((new Date(time).getTime() - opens) / HOUR);
  const barHours = mechanics.flatMap((mechanic) => mechanic.bars.map((bar) => hourOf(bar.from)));
  const firstBar = Math.max(0, Math.min(hourOf(now), ...barHours));
  const wanted = Math.max(firstBar, hourOf(now) - (MOST_HOURS - HOURS_AHEAD));
  const start = opens + Math.min(wanted, hoursOpen - MOST_HOURS) * HOUR;
  return withHours(start, start + MOST_HOURS * HOUR);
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
