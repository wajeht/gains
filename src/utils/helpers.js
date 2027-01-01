import dayjs from 'dayjs';

export function capitalizeAWord(word) {
  if (typeof word != 'string') throw new Error('Value must be string data type!'); // prettier-ignore
  if (word.length < 1) throw new Error('Value must be more than one character');

  const newLowercaseWord = word.toLowerCase();
  const uppercaseFirstCharacter = newLowercaseWord[0].toUpperCase();
  const theRest = newLowercaseWord.slice(1);

  return uppercaseFirstCharacter + theRest;
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function gainsCurrentDateTime() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

export function gainsDateDisplay(date) {
  return dayjs(date).format('YYYY/MM/DD');
}

export function formatToGainsDateLocal(date) {
  return dayjs(date).format('YYYY-MM-DDTHH:mm');
}

export function isMobile() {
  return window.innerWidth <= 800 && window.innerHeight <= 600;
}

export function calculateE1RM(weight, rpe, reps) {
  if (!rpe) {
    return Math.ceil(weight * (reps - 1) * 0.03) + weight;
  } else {
    // prettier-ignore
    return (Math.ceil(weight * ((10 - (rpe + 1)) + reps) * 0.03 + weight));
  }
}

/** Totals per exercise, the one with the most volume first. */
export function summarizeSets(sets) {
  const exercises = new Map();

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

export function filesize(bytes) {
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  while (bytes >= 1024 && i < units.length - 1) {
    bytes /= 1024;
    i++;
  }
  return `${bytes.toFixed(1)} ${units[i]}`;
}
