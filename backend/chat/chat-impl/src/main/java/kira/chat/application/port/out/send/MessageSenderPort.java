package kira.chat.application.port.out.send;

import common.domain.entity.Id;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Message;

public interface MessageSenderPort {
    void sendToBoth(Message message, Id<User> senderId, Id<User> recipientId);
}
