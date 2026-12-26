// Every date and time is shown in the garage's own time, wherever the browser is.
const GARAGE_TIME = { timeZone: 'Asia/Kathmandu' };

const timeFormat = new Intl.DateTimeFormat('en-GB', {
  ...GARAGE_TIME,
  hour: '2-digit',
  minute: '2-digit',
});
const dayFormat = new Intl.DateTimeFormat('en-GB', {
  ...GARAGE_TIME,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  ...GARAGE_TIME,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const wholeRupees = new Intl.NumberFormat('en-IN');
const rupeesAndPaisa = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 });

export function formatTime(date) {
  return timeFormat.format(new Date(date));
}

export function formatDate(date) {
  return dateFormat.format(new Date(date));
}

// "Sun 27 Dec"
export function formatDay(date) {
  return dayFormat.format(new Date(date)).replace(',', '');
}

export function isSameDay(one, other) {
  return formatDate(one) === formatDate(other);
}

// "14:30" today, "Sun 27 Dec, 14:30" on any other day.
export function formatWhen(date) {
  return isSameDay(date, new Date()) ? formatTime(date) : `${formatDay(date)}, ${formatTime(date)}`;
}

// 95 becomes "1 h 35 min".
export function formatMinutes(minutes) {
  const total = Math.round(minutes);
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

// 125000 becomes "Rs 1,250". Paisa are only shown when there are any.
export function formatMoney(paisa) {
  const format = paisa % 100 === 0 ? wholeRupees : rupeesAndPaisa;
  // A no-break space keeps "Rs" and the amount on one line.
  return `Rs\u00a0${format.format(paisa / 100)}`;
}

// On a bill every amount has its paisa, so that the column lines up: "Rs 1,250.00".
export function formatBillAmount(paisa) {
  return `Rs\u00a0${rupeesAndPaisa.format(paisa / 100)}`;
}

export const VEHICLE_TYPES = { BIKE: 'Bike', CAR: 'Car' };
