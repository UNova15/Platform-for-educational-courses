package kira.chat.adapter.out.websocket;

import kira.chat.domain.message.Message;

class MessageMapper {
    static MessageSenderAdapter.MessageToSend mapToMessageToSend(Message message) {
        return new MessageSenderAdapter.MessageToSend(
                message.id().value(),
                message.chatId().value(),
                message.senderId().value(),
                message.text().value(),
                message.sentAt());
    }
}
