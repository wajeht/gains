import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { lstatSync, readFileSync, writeFileSync } from 'fs';

export function loadServerSecret(base: string) {
    if (base === ':memory:') return randomBytes(32);
    const file = base + '.key';
    const stat = lstatSync(file, { throwIfNoEntry: false });
    if (!stat) {
        const key = randomBytes(32);
        writeFileSync(file, key, { flag: 'wx', mode: 0o600 });
        return key;
    }
    if (!stat.isFile() || stat.mode & 0o077 || stat.size !== 32)
        throw new Error('Invalid server key or permissions.');
    return readFileSync(file);
}

export function createKeyCipher(secret: Buffer) {
    return {
        encrypt(value: string) {
            const iv = randomBytes(12);
            const cipher = createCipheriv('aes-256-gcm', secret, iv);
            const data = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
            return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64');
        },
        decrypt(value: string) {
            const data = Buffer.from(value, 'base64');
            const decipher = createDecipheriv('aes-256-gcm', secret, data.subarray(0, 12));
            decipher.setAuthTag(data.subarray(12, 28));
            return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString(
                'utf8',
            );
        },
    };
}
