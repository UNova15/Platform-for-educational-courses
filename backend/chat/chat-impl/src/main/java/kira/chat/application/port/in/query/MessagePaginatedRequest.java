package kira.chat.application.port.in.query;

import common.domain.entity.Id;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Message;

public record MessagePaginatedRequest(
        Id<Chat> chatId, Id<User> userId, PagePosition pagePosition, Id<Message> messageId, int limit) {

    public enum PagePosition {
        BEFORE,
        AFTER,
        LATEST
    }
}
