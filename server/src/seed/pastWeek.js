// The finished visits of the last six working days, in the order the customers arrived.
// Each row: day (0 = six working days ago), plate, services, arrived, started, finished,
// mechanic, and how many minutes before the promised time the job was done (negative = late).
export const PAST_VISITS = [
  [0, 'BA 45 PA 2318', ['Puncture repair'], '09:10', '09:12', '09:27', 'ramesh', 10],
  [0, 'BA 12 CHA 5621', ['Oil change'], '09:20', '09:22', '10:05', 'sita', 8],
  [0, 'BA 61 PA 7752', ['Brake pads'], '10:30', '10:35', '11:25', 'ramesh', 5],
  [0, 'BA 52 PA 8361', ['Oil change'], '14:00', '14:05', '14:18', 'sita', 12],
  [1, 'BA 88 PA 1596', ['Full servicing'], '09:05', '09:10', '11:20', 'ramesh', -8],
  [1, 'BA 9 CHA 8034', ['Battery replacement'], '09:40', '09:45', '10:05', 'sita', 10],
  [1, 'BA 34 PA 6125', ['Puncture repair'], '11:00', '11:30', '11:46', 'sita', 4],
  [2, 'BA 3 CHA 4409', ['Clutch repair'], '09:15', '09:20', '12:35', 'ramesh', 20],
  [2, 'BA 70 PA 5284', ['Oil change'], '13:00', '13:20', '13:34', 'sita', 6],
  [3, 'BA 16 CHA 1187', ['Oil change'], '09:30', '09:35', '10:20', 'ramesh', 15],
  [3, 'BA 78 PA 9043', ['Puncture repair'], '09:45', '09:50', '10:04', 'sita', 9],
  [3, 'BA 45 PA 2318', ['Brake pads'], '12:00', '12:30', '13:20', 'sita', -6],
  [4, 'BA 61 PA 7752', ['Full servicing'], '09:00', '09:05', '11:00', 'sita', 12],
  [4, 'BA 20 CHA 2745', ['Battery replacement'], '11:00', '11:05', '11:25', 'sita', 10],
  [5, 'BA 34 PA 6125', ['Oil change'], '09:10', '09:15', '09:31', 'ramesh', 11],
  [5, 'BA 88 PA 1596', ['Puncture repair'], '10:20', '10:50', '11:08', 'ramesh', -12],
  [5, 'BA 93 PA 4470', ['Full servicing'], '13:00', '13:10', '15:05', 'sita', 18],
];

// One visit that began with a diagnosis, so there is a bill with both on it.
export const PAST_REPAIR = {
  day: 2,
  plate: 'BA 93 PA 4470',
  problem: 'Brakes make a grinding noise',
  mechanic: 'sita',
  times: { arrived: '10:00', started: '10:10', diagnosed: '10:35', approved: '10:50' },
  repair: { started: '11:00', finished: '11:50' },
  result: {
    repairNeeded: true,
    diagnosisNotes: 'Brake pads worn to the metal',
    estimateMinutes: 45,
    requiredSkills: ['general'],
    labourPrice: 40000,
  },
  part: 'Brake pad set',
};
