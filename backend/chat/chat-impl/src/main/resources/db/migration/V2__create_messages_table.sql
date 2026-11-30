CREATE TABLE chat.messages
(
    id        BIGSERIAL     NOT NULL PRIMARY KEY,
    chat_id   BIGINT        NOT NULL REFERENCES chat.chats (id),
    sender_id BIGINT        NOT NULL,
    text      VARCHAR(4000) NOT NULL,
    sent_at   TIMESTAMP     NOT NULL,
    is_read   BOOLEAN       NOT NULL
);