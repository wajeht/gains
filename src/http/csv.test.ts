import { expect, test } from 'bun:test';
import { csv } from './csv.ts';

test('writes values that spreadsheets read back safely', () => {
    expect(
        csv([
            { name: 'Squat, "paused"', weight: -5, notes: '=1+1' },
            { name: 'Two\nlines', weight: null, notes: 'plain' },
        ]),
    ).toBe('name,weight,notes\r\n"Squat, ""paused""",-5,\'=1+1\r\n"Two\nlines",,plain\r\n');
});
