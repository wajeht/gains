import { expect, onTestFinished, test, vi } from 'bun:test';
import { createServer } from 'net';
import { createMailer } from './mailer.ts';

const mail = { to: 'ana@example.com', subject: 'Hello', text: 'Hi Ana' };
const account = { user: '', password: '', from: 'gains@example.com' };

test('sends plain text over SMTP', async () => {
    let received = '';
    const server = createServer((socket) => {
        let reading = false;
        socket.write('220 test\r\n');
        socket.on('data', (data) => {
            const text = data.toString();
            received += text;
            if (reading && !received.includes('\r\n.\r\n')) return;
            if (text.startsWith('DATA')) reading = true;
            else reading = false;
            socket.write(text.startsWith('DATA') ? '354 go\r\n' : '250 ok\r\n');
            if (text.startsWith('QUIT')) socket.end();
        });
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    onTestFinished(() => void server.close());
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Expected a port');

    const logger = { info: vi.fn(), error: vi.fn() };
    const mailer = createMailer({ ...account, host: '127.0.0.1', port: address.port, logger });
    await mailer.send(mail);
    expect(logger.error).not.toHaveBeenCalled();
    expect(received).toContain('From: Gains <gains@example.com>');
    expect(received).toContain('RCPT TO:<ana@example.com>');
    expect(received).toContain('Hi Ana');
});

test('a failed or disabled email never stops the app', async () => {
    const logger = { info: vi.fn(), error: vi.fn() };
    await createMailer({ ...account, host: '', port: 587, logger }).send(mail);
    expect(logger.info).toHaveBeenCalledWith('mail.disabled', { subject: 'Hello' });
    await createMailer({ ...account, host: '127.0.0.1', port: 1, logger }).send(mail);
    expect(logger.error).toHaveBeenCalledWith('mail.failed', expect.anything());
});
