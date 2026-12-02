import {Client} from '@stomp/stompjs';

const sleep = ms => new Promise(r => setTimeout(r, ms));

function connect(name, jwt) {
    return new Promise((resolve, reject) => {
        const c = new Client({
            brokerURL: 'ws://localhost/api/handshake',
            connectHeaders: {Auth: jwt},
            reconnectDelay: 0,
            onConnect: () => {
                c.subscribe('/user/queue/chat', m => console.log(`[${name}] chat  `, m.body));
                //  c.subscribe('/user/queue/errors', m => console.log(`[${name}] error `, m.body));
                resolve(c);
            },
            onStompError: f => {
                console.log(`[${name}] STOMP ERROR`, f.headers.message);
                reject(f);
            },
            onWebSocketClose: () => console.log(`[${name}] closed`),
        });
        c.activate();
    });
}

const student = await connect('student', process.env.STUDENT_JWT);
const teacher = await connect('teacher', process.env.TEACHER_JWT);

student.publish({
    destination: '/app/chat/start',
    body: JSON.stringify({recipientId: 1, courseId: 1}),
});
await sleep(500);

student.publish({destination: '/app/chat/1/send', body: JSON.stringify({text: 'привет'})});
await sleep(500);

// негативные кейсы
/*student.publish({destination: '/app/chat/1/send', body: '{}'});
student.publish({destination: '/app/chat/999/send', body: JSON.stringify({text: 'x'})});*/
await sleep(500);

await student.deactivate();
await teacher.deactivate();