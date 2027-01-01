import { expect, test } from 'bun:test';
import { calendarDayText, countText, durationText, localTime, personName } from './format.ts';

test('writes times and counts the way people say them', () => {
    expect(durationText(45 * 60_000)).toBe('45 min');
    expect(durationText(95 * 60_000)).toBe('1 h 35 min');
    expect(countText(1, 'set')).toBe('1 set');
    expect(countText(2, 'entry', 'entries')).toBe('2 entries');
    expect(calendarDayText('2026-12-31')).toContain('31');
});

test('fills date inputs with the time of this device', () => {
    const time = new Date('2026-12-31T18:05').getTime();
    expect(localTime(time)).toBe('2026-12-31T18:05');
});

test('calls people by their name, or else by their username', () => {
    expect(personName({ username: 'ana', firstName: 'Ana', lastName: 'Lift' })).toBe('Ana Lift');
    expect(personName({ username: 'ana', firstName: '', lastName: '' })).toBe('ana');
});
