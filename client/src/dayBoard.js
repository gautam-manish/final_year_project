const HOUR = 60 * 60 * 1000;
const MOST_HOURS = 10;

// Which hours the day board shows. A normal working day fits as a whole. If the garage is open
// longer, the board begins with the oldest block, so that the blocks stay wide enough to read.
export function boardHours({ now, dayStart, dayEnd, mechanics }) {
  const opens = new Date(dayStart).getTime();
  const closes = new Date(dayEnd).getTime();
  const blockStarts = mechanics.flatMap((mechanic) => mechanic.lane.map((block) => new Date(block.start).getTime()));
  const isLong = closes - opens > MOST_HOURS * HOUR;

  const earliest = Math.max(opens, Math.min(new Date(now).getTime(), ...blockStarts));
  const start = isLong ? earliest - ((earliest - opens) % HOUR) : opens;
  const end = isLong ? Math.min(closes, start + MOST_HOURS * HOUR) : closes;

  const hours = [];
  for (let hour = start; hour <= end; hour += HOUR) hours.push(hour);
  return { start, end, hours };
}

// Where a time lies on the board, from 0 to 100 percent.
export function positionOn({ start, end }, time) {
  const position = ((new Date(time).getTime() - start) / (end - start)) * 100;
  return Math.min(100, Math.max(0, position));
}
