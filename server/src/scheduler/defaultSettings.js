// The starting values of section 7 of the specification. The garage can change them on the
// Settings page. The scheduler receives settings as an argument and never reads this file.
export const defaultSettings = {
  quickJobMax: 20,
  longJobMin: 60,
  interruptionBudgetPct: 0.2,
  minWorkGap: 30,
  freeSoon: 15,
  changeover: 5,
  quoteBuffer: 15,
  overrunFloor: 5,
  learningRate: 0.3,
  diagnosisMinutes: 30,
  promptExpiry: 5,
  declineCooldown: 15,
  openTime: '09:00',
  closeTime: '18:00',
  closedDays: ['Saturday'],
};
