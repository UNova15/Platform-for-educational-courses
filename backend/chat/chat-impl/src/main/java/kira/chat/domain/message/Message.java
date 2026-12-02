package kira.chat.domain.message;

import common.domain.entity.Id;
import common.domain.exception.DomainValidationException;
import kira.chat.domain.ChatAggregateType;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.experimental.Accessors;

import java.time.Instant;

@Getter
@Accessors(fluent = true)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class Message {
    private final Id<Message> id;
    private final Id<Chat> chatId;
    private final Id<User> senderId;
    private final Text text;
    private final Instant sentAt;
    private boolean isRead;

    public static Message create(Id<Chat> chatId, Id<User> senderId, Text text) {
        if (chatId == null || senderId == null || text == null) {
            throw new DomainValidationException("Empty data to create message", ChatAggregateType.CHAT);
        }
        return new Message(null, chatId, senderId, text, Instant.now(), false);
    }

    public static Message restore(
            Id<Message> id, Id<Chat> chatId, Id<User> senderId, Text text, Instant sentAt, boolean isRead) {
        return new Message(id, chatId, senderId, text, sentAt, isRead);
    }
}
