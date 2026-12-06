package kira.chat.application.port.out.persistence.message;

import kira.chat.domain.message.Message;

public interface MessageSavePort {
    Message save(Message message);
}
