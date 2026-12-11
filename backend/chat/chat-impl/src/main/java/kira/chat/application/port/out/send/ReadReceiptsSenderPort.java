package kira.chat.application.port.out.send;

import common.domain.entity.Id;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Message;

public interface ReadReceiptsSenderPort {
    void sendReadReceipt(Id<User> recipientId, Id<User> readerId, Id<Chat> chatId, Id<Message> upToMessageId);
}
