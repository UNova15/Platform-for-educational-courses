CREATE TABLE chat.messages
(
    id        BIGSERIAL     NOT NULL PRIMARY KEY,
    chat_id   BIGINT        NOT NULL REFERENCES chat.chats (id) ON DELETE CASCADE,
    sender_id BIGINT        NOT NULL,
    text      VARCHAR(4000) NOT NULL CHECK ( length(trim(text)) > 0),
    sent_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    is_read   BOOLEAN       NOT NULL DEFAULT FALSE
);