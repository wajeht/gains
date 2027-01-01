const day = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const dayThisYear = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const clock = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });
const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

/** Leaves the year out when it is the current one. */
export function dateText(time: number) {
    const isThisYear = new Date(time).getFullYear() === new Date().getFullYear();
    return (isThisYear ? dayThisYear : day).format(time);
}

export function timeText(time: number) {
    return clock.format(time);
}

export function dateTimeText(time: number) {
    return `${dateText(time)}, ${timeText(time)}`;
}

/** A calendar day such as 2026-12-31, which has no time zone. */
export function calendarDayText(date: string) {
    return dateText(new Date(date + 'T00:00').getTime());
}

export function numberText(value: number) {
    return number.format(value);
}

export function durationText(milliseconds: number) {
    const minutes = Math.round(milliseconds / 60_000);
    const hours = Math.floor(minutes / 60);
    return hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
}

export function countText(count: number, one: string, many = one + 's') {
    return `${numberText(count)} ${count === 1 ? one : many}`;
}

/** The value of a date input in the time zone of this device. */
export function calendarDay(time = Date.now()) {
    return localTime(time).slice(0, 10);
}

/** The value of a date and time input in the time zone of this device. */
export function localTime(time = Date.now()) {
    const offset = new Date(time).getTimezoneOffset() * 60_000;
    return new Date(time - offset).toISOString().slice(0, 16);
}

export function personName(person: { username: string; firstName: string; lastName: string }) {
    return `${person.firstName} ${person.lastName}`.trim() || person.username;
}
