package kira.chat.adapter.out.websocket;

import kira.chat.domain.message.Message;

class MessageMapper {
    static MessageToSend map(Message message) {
        return new MessageToSend(
                message.id().value(),
                message.chatId().value(),
                message.senderId().value(),
                message.text().value(),
                message.sentAt());
    }
}
