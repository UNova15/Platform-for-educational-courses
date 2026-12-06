import assert from 'node:assert/strict';
import {Client} from '@stomp/stompjs';

const WS_URL = process.env.WS_URL ?? 'ws://localhost/api/handshake';

const DEST = {
    started: process.env.CHAT_STARTED_DEST ?? '/user/queue/chat/started',
    messages: process.env.CHAT_MESSAGES_DEST ?? '/user/queue/chat/messages',
    readReceipts: process.env.CHAT_READ_RECEIPTS_DEST ?? '/user/queue/chat/read-receipts',
    errors: process.env.CHAT_ERRORS_DEST ?? '/user/queue/chat/errors',
};

const SUBSCRIPTIONS = Object.values(DEST);

function parseBody(rawBody) {
    if (typeof rawBody !== 'string') {
        return rawBody;
    }

    try {
        return JSON.parse(rawBody);
    } catch {
        return rawBody;
    }
}

class Inbox {
    #events = [];
    #waiters = [];

    push(destination, frame) {
        const event = {
            destination,
            body: parseBody(frame.body),
            headers: frame.headers ?? {},
            rawBody: frame.body,
        };

        const waiterIndex = this.#waiters.findIndex(
            waiter =>
                waiter.destination === destination &&
                waiter.predicate(event.body, event),
        );

        if (waiterIndex >= 0) {
            const [waiter] = this.#waiters.splice(waiterIndex, 1);
            clearTimeout(waiter.timer);
            waiter.resolve(event);
            return;
        }

        this.#events.push(event);
    }

    waitFor(destination, predicate = () => true, timeoutMs = 5000) {
        const eventIndex = this.#events.findIndex(
            event =>
                event.destination === destination &&
                predicate(event.body, event),
        );

        if (eventIndex >= 0) {
            return Promise.resolve(this.#events.splice(eventIndex, 1)[0]);
        }

        return new Promise((resolve, reject) => {
            const waiter = {
                destination,
                predicate,
                resolve,
                reject,
                timer: setTimeout(() => {
                    this.#waiters = this.#waiters.filter(item => item !== waiter);
                    reject(new Error(`Timeout waiting for ${destination}`));
                }, timeoutMs),
            };

            this.#waiters.push(waiter);
        });
    }
}

async function connect(name, jwt) {
    assert.ok(jwt, `Не задан JWT для ${name}`);

    const inbox = new Inbox();
    let client;
    let connected = false;
    let connectionTimer;

    const connectedPromise = new Promise((resolve, reject) => {
        connectionTimer = setTimeout(() => {
            reject(new Error(`[${name}] Timeout connecting to ${WS_URL}`));
        }, 10000);

        client = new Client({
            brokerURL: WS_URL,
            connectHeaders: {Auth: jwt},
            reconnectDelay: 0,
            connectionTimeout: 10000,

            onConnect: () => {
                connected = true;
                clearTimeout(connectionTimer);

                // Это несколько STOMP SUBSCRIBE-фреймов по одному WebSocket-соединению.
                for (const destination of SUBSCRIPTIONS) {
                    client.subscribe(destination, frame => inbox.push(destination, frame));
                }

                console.log(`[${name}] connected`);
                resolve({client, inbox});
            },

            onStompError: frame => {
                const errorBody = JSON.stringify({
                    kind: 'STOMP_ERROR',
                    message: frame.headers?.message,
                    body: frame.body,
                });

                if (!connected) {
                    clearTimeout(connectionTimer);
                    reject(new Error(`[${name}] STOMP CONNECT error: ${errorBody}`));
                    return;
                }

                // Протокольная STOMP-ошибка, отдельно от прикладных сообщений
                // на /user/queue/chat/errors.
                inbox.push(DEST.errors, {body: errorBody, headers: frame.headers});
            },

            onWebSocketError: () => {
                if (!connected) {
                    clearTimeout(connectionTimer);
                    reject(new Error(`[${name}] WebSocket connection error`));
                }
            },

            onWebSocketClose: event => {
                if (!connected) {
                    clearTimeout(connectionTimer);
                    reject(new Error(`[${name}] WebSocket closed before STOMP CONNECTED (${event.code})`));
                } else {
                    console.log(`[${name}] closed (${event.code})`);
                }
            },
        });

        client.activate();
    });

    try {
        return await connectedPromise;
    } catch (error) {
        clearTimeout(connectionTimer);
        await client?.deactivate();
        throw error;
    }
}

function publishJson(client, destination, body) {
    client.publish({
        destination,
        headers: {'content-type': 'application/json'},
        body: JSON.stringify(body),
    });
}

function extractChatId(body) {
    const value = body?.chatId ?? body?.data?.chatId ?? body?.id;
    const chatId = Number(value);

    assert.ok(Number.isSafeInteger(chatId) && chatId > 0, `Не найден chatId в ответе: ${JSON.stringify(body)}`);
    return chatId;
}

function extractMessageId(body) {
    const value = body?.messageId ?? body?.id;
    const messageId = Number(value);

    assert.ok(
        Number.isSafeInteger(messageId) && messageId > 0,
        `Не найден messageId в сообщении: ${JSON.stringify(body)}`,
    );
    return messageId;
}

async function startChat(client, inbox, recipientId, courseId) {
    const responsePromise = inbox.waitFor(
        DEST.started,
        body => {
            try {
                extractChatId(body);
                return true;
            } catch {
                return false;
            }
        },
    );

    publishJson(client, '/app/chat/start', {recipientId, courseId});

    return extractChatId((await responsePromise).body);
}

async function expectError(client, inbox, destination, body, description) {
    const errorPromise = inbox.waitFor(DEST.errors);
    publishJson(client, destination, body);

    const error = await errorPromise;
    console.log(`[negative] ${description}:`, error.rawBody);
    return error;
}

const connectedClients = [];

try {
    const studentId = Number(process.env.STUDENT_ID ?? 2);
    const teacherId = Number(process.env.TEACHER_ID ?? 1);
    const courseId = Number(process.env.COURSE_ID ?? 1);

    const student = await connect('student', process.env.STUDENT_JWT);
    connectedClients.push(student);

    const teacher = await connect('teacher', process.env.TEACHER_JWT);
    connectedClients.push(teacher);

    // Создание чата. Ответ ожидается только инициатором.
    const chatId = await startChat(student.client, student.inbox, teacherId, courseId);
    console.log(`[test] started chat ${chatId}`);

    // Повторный start должен вернуть тот же чат, а не создать дубликат.
    const chatIdAgain = await startChat(student.client, student.inbox, teacherId, courseId);
    assert.equal(chatIdAgain, chatId, 'Повторный start создал другой чат');
    console.log('[test] start is idempotent');

    // Оба ожидания регистрируем до отправки, чтобы не пропустить быстрый ответ.
    const uniqueText = `ws-test-${Date.now()}`;

    const teacherMessagePromise = teacher.inbox.waitFor(
        DEST.messages,
        body => body?.chatId === chatId && body?.text === uniqueText,
    );

    const studentEchoPromise = student.inbox.waitFor(
        DEST.messages,
        body => body?.chatId === chatId && body?.text === uniqueText,
    );

    publishJson(student.client, `/app/chat/${chatId}/send`, {text: uniqueText});

    const [teacherEvent, studentEvent] = await Promise.all([
        teacherMessagePromise,
        studentEchoPromise,
    ]);

    const receivedMessage = teacherEvent.body;
    const senderCopy = studentEvent.body;
    const messageId = extractMessageId(receivedMessage);

    assert.equal(receivedMessage.senderId, studentId);
    assert.equal(senderCopy.id ?? senderCopy.messageId, messageId);

    console.log(`[test] message ${messageId} delivered to sender and recipient`);

    // Преподаватель прочитал сообщение студента.
    const receiptPromise = student.inbox.waitFor(
        DEST.readReceipts,
        body =>
            body?.chatId === chatId &&
            body?.upToMessageId === messageId,
    );

    publishJson(
        teacher.client,
        `/app/chat/${chatId}/messages/read`,
        {upToMessageId: messageId},
    );

    const receipt = await receiptPromise;
    console.log('[test] read receipt received:', receipt.body);

    // Отрицательные проверки требуют, чтобы backend отправлял ошибки
    // на /user/queue/chat/errors (например, через @MessageExceptionHandler).
    if (process.env.RUN_NEGATIVE_TESTS === '1') {
        await expectError(
            student.client,
            student.inbox,
            `/app/chat/${chatId}/send`,
            {},
            'пустой запрос на отправку',
        );

        const unknownChatId = Number(process.env.UNKNOWN_CHAT_ID ?? 999999999);

        await expectError(
            student.client,
            student.inbox,
            `/app/chat/${unknownChatId}/send`,
            {text: 'unknown chat test'},
            'несуществующий чат',
        );

        if (process.env.OTHER_JWT) {
            const other = await connect('other-user', process.env.OTHER_JWT);
            connectedClients.push(other);

            await expectError(
                other.client,
                other.inbox,
                `/app/chat/${chatId}/send`,
                {text: 'unauthorized participant test'},
                'пользователь, не являющийся участником чата',
            );
        }
    }

    console.log('[test] all enabled checks passed');
} catch (error) {
    console.error('[test] FAILED:', error);
    process.exitCode = 1;
} finally {
    await Promise.all(
        connectedClients.map(({client}) => client.deactivate()),
    );
}