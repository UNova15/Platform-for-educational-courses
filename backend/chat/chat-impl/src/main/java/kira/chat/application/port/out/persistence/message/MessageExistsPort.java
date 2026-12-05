package kira.chat.application.port.out.persistence.message;

import common.domain.entity.Id;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.message.Message;

public interface MessageExistsPort {

    boolean isExistsMessageByIdAndChatId(Id<Chat> chatId, Id<Message> messageId);
}
