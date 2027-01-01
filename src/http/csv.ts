type Cell = string | number | boolean | null;

function field(value: Cell) {
    const text = String(value ?? '');
    // Spreadsheets run text that looks like a formula.
    const safe = typeof value === 'string' && /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
    return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function csv(rows: readonly Record<string, Cell>[]) {
    const columns = Object.keys(rows[0] ?? {});
    const lines = rows.map((row) => columns.map((name) => field(row[name] ?? null)).join(','));
    return [columns.join(','), ...lines].join('\r\n') + '\r\n';
}

export function isoTime(time: number | null) {
    return time === null ? null : new Date(time).toISOString();
}
