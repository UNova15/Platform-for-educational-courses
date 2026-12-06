package kira.chat.application.port.out.persistence.message;

import common.domain.entity.Id;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Message;

public interface MarkMessageReadPort {
    void markIncomingMessagesReadThrough(Id<Chat> chatId, Id<User> readerId, Id<Message> upToMessageId);
}
