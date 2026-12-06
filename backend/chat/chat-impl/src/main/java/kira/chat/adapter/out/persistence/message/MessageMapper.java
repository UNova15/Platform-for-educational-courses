package kira.chat.adapter.out.persistence.message;

import common.domain.entity.Id;
import kira.chat.domain.message.Message;
import kira.chat.domain.message.Text;

public class MessageMapper {

    public static Message toDomain(MessageEntity entity) {
        return Message.restore(
                Id.of(entity.id()),
                Id.of(entity.chatId()),
                Id.of(entity.senderId()),
                Text.of(entity.text()),
                entity.sentAt(),
                entity.isRead());
    }

    public static MessageEntity toEntity(Message message) {
        Long messageId = message.id() == null ? null : message.id().value();
        return new MessageEntity(
                messageId,
                message.chatId().value(),
                message.senderId().value(),
                message.text().value(),
                message.sentAt(),
                message.isRead());
    }
}
