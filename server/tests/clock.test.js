// Real dates and working minutes. 27 December 2026 is a Sunday; Saturday is closed.
import { describe, expect, it } from 'vitest';
import { toEndDate, toStartDate, toWorkingMinutes, workingDay } from '../src/scheduler/clock.js';
import { defaultSettings as settings } from '../src/scheduler/defaultSettings.js';

const nepal = (day, clockTime) => new Date(`2026-12-${day}T${clockTime}:00+05:45`);
const minutesBetween = (from, to) =>
  toWorkingMinutes(to, settings) - toWorkingMinutes(from, settings);

describe('the working clock', () => {
  it('10. carries a job over closing time to the next morning', () => {
    const start = toWorkingMinutes(nepal(27, '16:00'), settings);
    expect(toEndDate(start + 180, settings)).toEqual(nepal(28, '10:00'));
  });

  it('10. skips Saturday', () => {
    const fridayAfternoon = toWorkingMinutes(nepal(25, '16:00'), settings);
    expect(toEndDate(fridayAfternoon + 180, settings)).toEqual(nepal(27, '10:00'));
    expect(minutesBetween(nepal(25, '18:00'), nepal(27, '09:00'))).toBe(0);
    expect(minutesBetween(nepal(26, '09:00'), nepal(26, '17:00'))).toBe(0);
  });

  it('does not count the night', () => {
    expect(minutesBetween(nepal(27, '17:50'), nepal(28, '09:10'))).toBe(20);
    expect(minutesBetween(nepal(27, '20:00'), nepal(28, '07:00'))).toBe(0);
  });

  it('carries a job longer than a day over several days', () => {
    const start = toWorkingMinutes(nepal(24, '15:00'), settings); // Thursday
    expect(toEndDate(start + 900, settings)).toEqual(nepal(27, '12:00')); // 180 + 540 + 180
  });

  it('ends work at closing time but starts the next work in the morning', () => {
    const closing = toWorkingMinutes(nepal(27, '18:00'), settings);
    expect(toEndDate(closing, settings)).toEqual(nepal(27, '18:00'));
    expect(toStartDate(closing, settings)).toEqual(nepal(28, '09:00'));
  });

  it('knows the opening and closing time of a day, and shows the next one after closing', () => {
    const noon = toWorkingMinutes(nepal(27, '12:00'), settings);
    const sunday = { dayStart: nepal(27, '09:00'), dayEnd: nepal(27, '18:00') };
    expect(workingDay(noon, settings)).toEqual(sunday);
    const friday = toWorkingMinutes(nepal(25, '19:00'), settings);
    expect(workingDay(friday, settings)).toEqual(sunday);
  });

  it('turns every open minute of two weeks into a number and back', () => {
    const first = toWorkingMinutes(nepal(13, '09:00'), settings);
    for (let minute = first; minute < first + 12 * 540; minute += 1) {
      expect(toWorkingMinutes(toStartDate(minute, settings), settings)).toBe(minute);
    }
  });

  it('follows other opening hours and other closed days', () => {
    const changed = { ...settings, openTime: '10:00', closeTime: '16:30', closedDays: ['Sunday'] };
    const start = toWorkingMinutes(nepal(26, '16:00'), changed); // an open Saturday
    expect(toEndDate(start + 60, changed)).toEqual(nepal(28, '10:30'));
  });
});
