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
