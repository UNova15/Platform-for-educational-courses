package kira.chat.application.port.in.usecase;

import common.domain.entity.Id;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Text;

public interface SendMessageUseCase {
    void send(Id<Chat> chatId, Id<User> senderId, Text text);
}
