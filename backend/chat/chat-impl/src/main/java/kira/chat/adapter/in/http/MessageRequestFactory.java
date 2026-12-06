package kira.chat.adapter.in.http;

import common.domain.entity.Id;
import kira.chat.application.port.in.query.MessagePaginatedRequest;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Message;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class MessageRequestFactory {

    public MessagePaginatedRequest create(
            Long beforeMessageId, Long afterMessageId, Id<User> userId, Id<Chat> chatId, int limit) {

        if (beforeMessageId != null) {
            Id<Message> id = Id.of(beforeMessageId);
            return new MessagePaginatedRequest(chatId, userId, MessagePaginatedRequest.PagePosition.BEFORE, id, limit);
        } else if (afterMessageId != null) {
            Id<Message> id = Id.of(afterMessageId);
            return new MessagePaginatedRequest(chatId, userId, MessagePaginatedRequest.PagePosition.AFTER, id, limit);
        } else {
            return new MessagePaginatedRequest(
                    chatId, userId, MessagePaginatedRequest.PagePosition.LATEST, null, limit);
        }
    }
}
