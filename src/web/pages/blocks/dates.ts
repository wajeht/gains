import { calendarDayText } from '@/format.ts';

export function blockDates({ startsOn, endsOn }: { startsOn: string; endsOn: string | null }) {
    const start = calendarDayText(startsOn);
    return endsOn ? `${start} to ${calendarDayText(endsOn)}` : `Since ${start}`;
}
