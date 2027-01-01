import dayjs, { type ConfigType } from 'dayjs';

export function capitalizeAWord(word: string) {
  if (typeof word != 'string') throw new Error('Value must be string data type!'); // prettier-ignore
  if (word.length < 1) throw new Error('Value must be more than one character');

  const newLowercaseWord = word.toLowerCase();
  const uppercaseFirstCharacter = newLowercaseWord[0].toUpperCase();
  const theRest = newLowercaseWord.slice(1);

  return uppercaseFirstCharacter + theRest;
}

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function gainsCurrentDateTime() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

export function gainsDateDisplay(date?: ConfigType) {
  return dayjs(date).format('YYYY/MM/DD');
}

export function formatToGainsDateLocal(date?: ConfigType) {
  return dayjs(date).format('YYYY-MM-DDTHH:mm');
}

export function isMobile() {
  return window.innerWidth <= 800 && window.innerHeight <= 600;
}

/** An emptied number input holds an empty string. */
type Rpe = number | '' | null | undefined;

export function calculateE1RM(weight: number, rpe: Rpe, reps: number) {
  if (!rpe) {
    return Math.ceil(weight * (reps - 1) * 0.03) + weight;
  } else {
    // prettier-ignore
    return (Math.ceil(weight * ((10 - (rpe + 1)) + reps) * 0.03 + weight));
  }
}

/** The weight for the given reps and RPE; the reverse of `calculateE1RM`. */
export function calculateWeight(e1RM: number, rpe: Rpe, reps: number) {
  return e1RM / (1 + (10 - ((rpe || 10) + 1) + reps) * 0.03);
}

export function roundToStep(weight: number, step: number) {
  return Math.round(weight / step) * step;
}

/** The plates for one side of the bar, heaviest first, and the weight that can't be loaded. */
export function calculatePlates(weight: number, bar: number, available: number[]) {
  let left = (weight - bar) / 2;
  const plates: number[] = [];

  for (const plate of [...available].sort((a, b) => b - a)) {
    while (left >= plate) {
      plates.push(plate);
      left -= plate;
    }
  }

  return { plates, remaining: left * 2 };
}

/** Opener, second and third attempt for the lift someone wants to finish with. */
export function calculateAttempts(goal: number, step: number) {
  return [0.91, 0.96, 1].map((percent) => roundToStep(goal * percent, step));
}

interface SummarySet {
  exercise_id: number;
  name: string;
  reps?: number | null;
  weight?: number | null;
  rpe?: number | null;
}

export interface ExerciseSummary {
  exercise_id: number;
  name: string;
  sets: number;
  reps: number;
  volume: number;
  e1rm: number;
}

/** Totals per exercise, the one with the most volume first. */
export function summarizeSets(sets: SummarySet[]) {
  const exercises = new Map<number, ExerciseSummary>();

  for (const { exercise_id, name, reps, weight, rpe } of sets) {
    const total = exercises.get(exercise_id) ?? {
      exercise_id,
      name,
      sets: 0,
      reps: 0,
      volume: 0,
      e1rm: 0,
    };
    total.sets += 1;
    total.reps += reps ?? 0;
    total.volume += (reps ?? 0) * (weight ?? 0);
    if (reps && weight) total.e1rm = Math.max(total.e1rm, calculateE1RM(weight, rpe, reps));
    exercises.set(exercise_id, total);
  }

  return [...exercises.values()].sort((a, b) => b.volume - a.volume);
}

export function filesize(bytes: number) {
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  while (bytes >= 1024 && i < units.length - 1) {
    bytes /= 1024;
    i++;
  }
  return `${bytes.toFixed(1)} ${units[i]}`;
}
