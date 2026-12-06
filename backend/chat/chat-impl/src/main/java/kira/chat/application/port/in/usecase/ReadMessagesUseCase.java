package kira.chat.application.port.in.usecase;

import common.domain.entity.Id;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Message;

public interface ReadMessagesUseCase {
    void readMessages(Id<User> recipientId, Id<Chat> chatId, Id<Message> upToMessageId);
}
