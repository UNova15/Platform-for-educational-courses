package kira.chat.adapter.out.valkey;

import common.domain.entity.Id;
import kira.chat.adapter.contracts.ChatMessageEvent;
import kira.chat.adapter.contracts.ReadReceiptEvent;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Message;

class EventMapper {
    static ChatMessageEvent toMessageEvent(Message message, Id<User> senderId, Id<User> recipientId) {
        return new ChatMessageEvent(
                message.id().value(),
                message.chatId().value(),
                message.text().value(),
                message.sentAt(),
                message.isRead(),
                senderId.value(),
                recipientId.value());
    }

    static ReadReceiptEvent toReadReceiptDto(
            Id<User> recipientId, Id<User> readerId, Id<Chat> chatId, Id<Message> upToMessageId) {
        return new ReadReceiptEvent(recipientId.value(), readerId.value(), chatId.value(), upToMessageId.value());
    }
}
