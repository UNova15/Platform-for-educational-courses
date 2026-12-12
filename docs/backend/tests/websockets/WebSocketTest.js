import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {Client} from '@stomp/stompjs';

const DEST = {
    started: process.env.CHAT_STARTED_DEST ?? '/user/queue/chat/started',
    messages: process.env.CHAT_MESSAGES_DEST ?? '/user/queue/chat/messages',
    readReceipts: process.env.CHAT_READ_RECEIPTS_DEST ?? '/user/queue/chat/read-receipts',
    errors: process.env.CHAT_ERRORS_DEST ?? '/user/queue/chat/errors',
};

const SUBSCRIPTIONS = Object.values(DEST);

const CONNECT_TIMEOUT_MS = Number(process.env.CONNECT_TIMEOUT_MS ?? 10_000);
const EVENT_TIMEOUT_MS = Number(process.env.EVENT_TIMEOUT_MS ?? 10_000);

// Simple broker может не подтверждать обработку SUBSCRIBE отдельным STOMP receipt.
// Даём ему немного времени перед отправкой команд.
const SUBSCRIPTION_SETTLE_MS = Number(process.env.SUBSCRIPTION_SETTLE_MS ?? 500);

// Короткое окно, чтобы обнаружить дублирующую доставку одного события.
const DUPLICATE_CHECK_MS = Number(process.env.DUPLICATE_CHECK_MS ?? 300);

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function requiredEnv(name) {
    const value = process.env[name]?.trim();
    assert.ok(value, `Не задана переменная окружения ${name}`);
    return value;
}

function positiveEnv(name, fallback) {
    const value = Number(process.env[name] ?? fallback);
    assert.ok(
        Number.isSafeInteger(value) && value > 0,
        `${name} должен быть положительным целым числом`,
    );
    return value;
}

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

function asPositiveId(value) {
    if (value === null || value === undefined || value === '') {
        return null;
    }

    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

class Inbox {
    #events = [];
    #waiters = [];

    push(destination, frame) {
        const event = {
            destination,
            body: parseBody(frame?.body),
            headers: frame?.headers ?? {},
            rawBody: frame?.body,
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

    waitFor(destination, predicate = () => true, timeoutMs = EVENT_TIMEOUT_MS) {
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
                timer: undefined,
            };

            waiter.timer = setTimeout(() => {
                this.#waiters = this.#waiters.filter(item => item !== waiter);
                reject(new Error(`Timeout waiting for ${destination}`));
            }, timeoutMs);

            this.#waiters.push(waiter);
        });
    }

    count(destination, predicate = () => true) {
        return this.#events.filter(
            event =>
                event.destination === destination &&
                predicate(event.body, event),
        ).length;
    }
}

async function connect(name, jwt, brokerURL) {
    assert.ok(jwt, `Не задан JWT для ${name}`);

    const inbox = new Inbox();
    let client;
    let connected = false;
    let connectionTimer;

    const connectedPromise = new Promise((resolve, reject) => {
        connectionTimer = setTimeout(() => {
            reject(new Error(`[${name}] Timeout connecting to ${brokerURL}`));
        }, CONNECT_TIMEOUT_MS);

        client = new Client({
            brokerURL,
            connectHeaders: {Auth: jwt},
            reconnectDelay: 0,
            connectionTimeout: CONNECT_TIMEOUT_MS,

            onConnect: () => {
                connected = true;
                clearTimeout(connectionTimer);

                // Это отдельные SUBSCRIBE-фреймы в рамках одного STOMP-соединения.
                for (const destination of SUBSCRIPTIONS) {
                    client.subscribe(destination, frame => inbox.push(destination, frame));
                }

                console.log(`[${name}] connected`);
                resolve({client, inbox, brokerURL});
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

                // STOMP ERROR — это не то же самое, что прикладное сообщение
                // на /user/queue/chat/errors, но сохраняем его в том же Inbox.
                inbox.push(DEST.errors, {
                    body: errorBody,
                    headers: frame.headers ?? {},
                });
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
                    reject(
                        new Error(
                            `[${name}] WebSocket closed before STOMP CONNECTED (${event?.code})`,
                        ),
                    );
                } else {
                    console.log(`[${name}] closed (${event?.code})`);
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
    const chatId = asPositiveId(value);

    assert.ok(
        chatId,
        `Не найден chatId в ответе: ${JSON.stringify(body)}`,
    );

    return chatId;
}

function extractMessageId(body) {
    const value =
        body?.messageId ??
        body?.id ??
        body?.data?.messageId ??
        body?.data?.id;

    const messageId = asPositiveId(value);

    assert.ok(
        messageId,
        `Не найден messageId в сообщении: ${JSON.stringify(body)}`,
    );

    return messageId;
}

async function startChat(connection, recipientId, courseId) {
    const responsePromise = connection.inbox.waitFor(
        DEST.started,
        body =>
            asPositiveId(body?.chatId ?? body?.data?.chatId ?? body?.id) !== null,
    );

    publishJson(connection.client, '/app/chat/start', {recipientId, courseId});

    return extractChatId((await responsePromise).body);
}

async function sendMessageAndCheck({
                                       sender,
                                       recipient,
                                       senderId,
                                       chatId,
                                       text,
                                       direction,
                                   }) {
    const matchesMessage = body =>
        asPositiveId(body?.chatId) === chatId &&
        body?.text === text;

    // Оба ожидания регистрируются до SEND, чтобы не пропустить быструю доставку.
    const recipientMessagePromise = recipient.inbox.waitFor(
        DEST.messages,
        matchesMessage,
    );
    const senderEchoPromise = sender.inbox.waitFor(
        DEST.messages,
        matchesMessage,
    );

    publishJson(sender.client, `/app/chat/${chatId}/send`, {text});

    const [recipientEvent, senderEvent] = await Promise.all([
        recipientMessagePromise,
        senderEchoPromise,
    ]);

    const messageId = extractMessageId(recipientEvent.body);

    assert.equal(asPositiveId(recipientEvent.body.chatId), chatId);
    assert.equal(asPositiveId(recipientEvent.body.senderId), senderId);
    assert.equal(extractMessageId(senderEvent.body), messageId);
    assert.equal(asPositiveId(senderEvent.body.senderId), senderId);

    // Проверяем, что одно событие не пришло повторно, например по локальному
    // и Valkey-пути одновременно.
    await sleep(DUPLICATE_CHECK_MS);

    assert.equal(
        recipient.inbox.count(DEST.messages, matchesMessage),
        0,
        `[${direction}] получатель получил дубликат сообщения ${messageId}`,
    );
    assert.equal(
        sender.inbox.count(DEST.messages, matchesMessage),
        0,
        `[${direction}] отправитель получил дубликат сообщения ${messageId}`,
    );

    console.log(`[test] ${direction}: message ${messageId} delivered`);

    return messageId;
}

async function markReadAndCheck({
                                    reader,
                                    messageOwner,
                                    readerId,
                                    chatId,
                                    messageId,
                                    direction,
                                }) {
    const matchesReceipt = body =>
        asPositiveId(body?.chatId) === chatId &&
        asPositiveId(body?.upToMessageId) === messageId;

    const receiptPromise = messageOwner.inbox.waitFor(
        DEST.readReceipts,
        matchesReceipt,
    );

    publishJson(
        reader.client,
        `/app/chat/${chatId}/messages/read`,
        {upToMessageId: messageId},
    );

    const receipt = await receiptPromise;

    assert.equal(asPositiveId(receipt.body.chatId), chatId);
    assert.equal(asPositiveId(receipt.body.upToMessageId), messageId);
    assert.equal(
        asPositiveId(receipt.body.readerId),
        readerId,
        `[${direction}] неверный readerId в read receipt`,
    );

    await sleep(DUPLICATE_CHECK_MS);

    assert.equal(
        messageOwner.inbox.count(DEST.readReceipts, matchesReceipt),
        0,
        `[${direction}] получатель получил дубликат read receipt`,
    );
    assert.equal(
        reader.inbox.count(DEST.readReceipts, matchesReceipt),
        0,
        `[${direction}] read receipt ошибочно доставлен самому читателю`,
    );

    console.log(`[test] ${direction}: read receipt routed correctly`);
}

async function expectError(connection, destination, body, description) {
    const errorPromise = connection.inbox.waitFor(DEST.errors);

    publishJson(connection.client, destination, body);

    await errorPromise;
    console.log(`[negative] ${description}: error received`);
}

async function main() {
    const connectedClients = [];

    try {
        const replicaAUrl = requiredEnv('REPLICA_A_WS_URL');
        const replicaBUrl = requiredEnv('REPLICA_B_WS_URL');

        assert.notEqual(
            replicaAUrl,
            replicaBUrl,
            'REPLICA_A_WS_URL и REPLICA_B_WS_URL должны быть разными',
        );

        const studentId = positiveEnv('STUDENT_ID', 2);
        const teacherId = positiveEnv('TEACHER_ID', 1);
        const courseId = positiveEnv('COURSE_ID', 1);

        assert.notEqual(studentId, teacherId, 'STUDENT_ID и TEACHER_ID должны различаться');

        console.log('[test] student will connect to replica A');
        const student = await connect(
            'student@replica-A',
            process.env.STUDENT_JWT,
            replicaAUrl,
        );
        connectedClients.push(student);

        console.log('[test] teacher will connect to replica B');
        const teacher = await connect(
            'teacher@replica-B',
            process.env.TEACHER_JWT,
            replicaBUrl,
        );
        connectedClients.push(teacher);

        await sleep(SUBSCRIPTION_SETTLE_MS);

        const chatId = await startChat(student, teacherId, courseId);
        console.log(`[test] started chat ${chatId}`);

        const chatIdAgain = await startChat(student, teacherId, courseId);
        assert.equal(chatIdAgain, chatId, 'Повторный start создал другой чат');
        console.log('[test] start is idempotent');

        const runId = randomUUID();

        // A -> B: сообщение студента должно попасть преподавателю на другой реплике.
        const studentMessageId = await sendMessageAndCheck({
            sender: student,
            recipient: teacher,
            senderId: studentId,
            chatId,
            text: `ws-multi-replica-${runId}-student-to-teacher`,
            direction: 'replica A -> replica B',
        });

        // Преподаватель читает сообщение; receipt должен вернуться студенту на A.
        await markReadAndCheck({
            reader: teacher,
            messageOwner: student,
            readerId: teacherId,
            chatId,
            messageId: studentMessageId,
            direction: 'receipt replica B -> replica A',
        });

        // B -> A: проверяем обратное направление доставки сообщений.
        const teacherMessageId = await sendMessageAndCheck({
            sender: teacher,
            recipient: student,
            senderId: teacherId,
            chatId,
            text: `ws-multi-replica-${runId}-teacher-to-student`,
            direction: 'replica B -> replica A',
        });

        // Студент читает сообщение; receipt должен вернуться преподавателю на B.
        await markReadAndCheck({
            reader: student,
            messageOwner: teacher,
            readerId: studentId,
            chatId,
            messageId: teacherMessageId,
            direction: 'receipt replica A -> replica B',
        });

        if (process.env.RUN_NEGATIVE_TESTS === '1') {
            await expectError(
                student,
                `/app/chat/${chatId}/send`,
                {},
                'пустой запрос на отправку',
            );

            const unknownChatId = positiveEnv('UNKNOWN_CHAT_ID', 999_999_999);

            await expectError(
                student,
                `/app/chat/${unknownChatId}/send`,
                {text: 'unknown chat test'},
                'несуществующий чат',
            );

            if (process.env.OTHER_JWT) {
                const other = await connect(
                    'other-user@replica-B',
                    process.env.OTHER_JWT,
                    replicaBUrl,
                );
                connectedClients.push(other);

                await sleep(SUBSCRIPTION_SETTLE_MS);

                await expectError(
                    other,
                    `/app/chat/${chatId}/send`,
                    {text: 'unauthorized participant test'},
                    'пользователь, не являющийся участником чата',
                );
            }
        }

        console.log('[test] all enabled multi-replica checks passed');
    } finally {
        await Promise.allSettled(
            connectedClients.map(({client}) => client.deactivate()),
        );
    }
}

main().catch(error => {
    console.error('[test] FAILED:', error);
    process.exitCode = 1;
});