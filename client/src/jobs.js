import { formatTime, formatWhen, isSameDay } from './format.js';

// What is done on a job, in a few words.
export function workOf(job) {
  if (job.type === 'DIAGNOSIS') return 'Diagnosis';
  if (job.type === 'REPAIR') return 'Repair after diagnosis';
  return job.services.map((service) => service.name).join(', ');
}

export function vehicleName(vehicle) {
  return `${vehicle.make} ${vehicle.model}`;
}

// The ready time is always a range and always "about": it is a forecast, not a promise.
export function readyRange(from, to) {
  const end = isSameDay(from, to) ? formatTime(to) : formatWhen(to);
  return `About ${formatWhen(from)} to ${end}`;
}

// Compares the finish with the range told to the customer, in minutes by the clock:
// above 0 is late, below 0 is before the range, 0 is inside it.
export function compareWithQuote({ quotedReadyFrom, quotedReadyTo, finishedAt }) {
  const minutesBetween = (from, to) => Math.round((new Date(to) - new Date(from)) / 60000);
  return (
    Math.max(0, minutesBetween(quotedReadyTo, finishedAt)) -
    Math.max(0, minutesBetween(finishedAt, quotedReadyFrom))
  );
}
