// The measures of the comparison, in the order of the table. Shorter is better, except for "how busy".
export const MEASURES = [
  { key: 'averageWait', name: 'Average wait, all jobs', unit: 'min' },
  { key: 'averageWaitQuick', name: 'Average wait, quick jobs', unit: 'min' },
  { key: 'averageWaitLong', name: 'Average wait, long jobs', unit: 'min' },
  { key: 'turnaroundLong', name: 'Arrival to finish, long jobs', unit: 'min' },
  { key: 'longestWait', name: 'Longest wait in a run', unit: 'min' },
  { key: 'forecastError', name: 'Error of the forecast', unit: 'min' },
  { key: 'utilisation', name: 'How busy the mechanics were', unit: '%' },
];

// The number as people read it: whole minutes, or a share as percent.
export function shownValue(measure, result) {
  return Math.round(measure.unit === '%' ? result[measure.key] * 100 : result[measure.key]);
}

// One line for each measure and one column for each algorithm, as in the table on the page.
export function toCsv({ load, runs, results }) {
  const lines = [
    ['Mechanics busy', `${Math.round(load * 100)}%`],
    ['Simulated weeks', runs],
    ['Measure', 'Unit', ...results.map((result) => result.name)],
    ...MEASURES.map((measure) => [
      measure.name,
      measure.unit,
      ...results.map((result) => shownValue(measure, result)),
    ]),
  ];
  // Quotes keep a comma inside a name from starting a new column.
  return lines.map((line) => line.map((cell) => `"${cell}"`).join(',')).join('\r\n');
}

// Lets the browser save a text as a file.
export function downloadFile(name, text) {
  const address = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = address;
  link.download = name;
  link.click();
  URL.revokeObjectURL(address);
}
