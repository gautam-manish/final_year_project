// Turns real dates into working minutes and back.
//
// The scheduler counts only the minutes when the garage is open. Working minute 0 is the
// first opening time on or after 1 January 1970, and the count stands still at night and on
// closed days. So a job left at 17:50 and started at 09:10 has waited 20 minutes, not 15 hours.
//
// Nepal is 5 hours 45 minutes ahead of UTC and never changes its clocks, so adding a fixed
// offset is enough and no time library is needed.

const KATHMANDU_OFFSET_MINUTES = 5 * 60 + 45;
const MS_PER_MINUTE = 60 * 1000;
const MINUTES_PER_DAY = 24 * 60;

// Day 0 (1 January 1970) was a Thursday, so the list starts there.
export const DAY_NAMES = ['Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday'];

// Working minutes from minute 0 until this date, rounded down to a whole minute.
export function toWorkingMinutes(date, settings) {
  const { open, dayLength } = openingHours(settings);
  const { day, minuteOfDay } = nepalTime(date);

  const minutesBeforeToday = countOpenDaysBefore(day, settings) * dayLength;
  if (!isOpenDay(day, settings)) return minutesBeforeToday;

  const minutesToday = Math.min(Math.max(minuteOfDay - open, 0), dayLength);
  return minutesBeforeToday + minutesToday;
}

// The working minutes between two dates.
export function minutesBetween(from, to, settings) {
  return toWorkingMinutes(to, settings) - toWorkingMinutes(from, settings);
}

// The real date when a piece of work at this working minute STARTS.
// Closing time and the next opening time are the same working minute; a start means the opening.
export function toStartDate(workingMinutes, settings) {
  const { open, dayLength } = openingHours(settings);
  const openDaysToSkip = Math.floor(workingMinutes / dayLength);
  const minutesToday = workingMinutes % dayLength;

  const day = findOpenDay(openDaysToSkip, settings);
  const localMinutes = day * MINUTES_PER_DAY + open + minutesToday;
  return new Date((localMinutes - KATHMANDU_OFFSET_MINUTES) * MS_PER_MINUTE);
}

// The real date when a piece of work at this working minute ENDS.
// Work that ends exactly at closing time is ready that evening, not the next morning, so we
// look up the last minute of the work and add one minute.
export function toEndDate(workingMinutes, settings) {
  const lastMinute = toStartDate(workingMinutes - 1, settings);
  return new Date(lastMinute.getTime() + MS_PER_MINUTE);
}

// The opening and closing time of the day this working minute belongs to.
export function workingDay(workingMinutes, settings) {
  const { dayLength } = openingHours(settings);
  const firstMinute = workingMinutes - (workingMinutes % dayLength);
  return {
    dayStart: toStartDate(firstMinute, settings),
    dayEnd: toEndDate(firstMinute + dayLength, settings),
  };
}

// True while the garage is open.
export function isOpenAt(date, settings) {
  const { open, dayLength } = openingHours(settings);
  const { day, minuteOfDay } = nepalTime(date);
  return isOpenDay(day, settings) && minuteOfDay >= open && minuteOfDay < open + dayLength;
}

// The day, counted from day 0, and the minutes since midnight in Nepal.
function nepalTime(date) {
  const utcMinutes = Math.floor(new Date(date).getTime() / MS_PER_MINUTE);
  const localMinutes = utcMinutes + KATHMANDU_OFFSET_MINUTES;
  return {
    day: Math.floor(localMinutes / MINUTES_PER_DAY),
    minuteOfDay: localMinutes % MINUTES_PER_DAY,
  };
}

function openingHours(settings) {
  const open = minutesFromMidnight(settings.openTime);
  return { open, dayLength: minutesFromMidnight(settings.closeTime) - open };
}

function minutesFromMidnight(clockTime) {
  const [hours, minutes] = clockTime.split(':').map(Number);
  return hours * 60 + minutes;
}

function isOpenDay(day, settings) {
  return !settings.closedDays.includes(DAY_NAMES[day % 7]);
}

// Every 7 days hold the same number of open days, so whole weeks are multiplied and only the
// last few days are counted one by one.
function countOpenDaysBefore(day, settings) {
  const wholeWeeks = Math.floor(day / 7);
  let openDays = wholeWeeks * openDaysPerWeek(settings);
  for (let d = wholeWeeks * 7; d < day; d += 1) {
    if (isOpenDay(d, settings)) openDays += 1;
  }
  return openDays;
}

// The day that has exactly this many open days before it and is open itself.
function findOpenDay(openDaysToSkip, settings) {
  const perWeek = openDaysPerWeek(settings);
  let day = Math.floor(openDaysToSkip / perWeek) * 7;
  let left = openDaysToSkip % perWeek;
  while (left > 0 || !isOpenDay(day, settings)) {
    if (isOpenDay(day, settings)) left -= 1;
    day += 1;
  }
  return day;
}

function openDaysPerWeek(settings) {
  return DAY_NAMES.filter((name) => !settings.closedDays.includes(name)).length;
}
