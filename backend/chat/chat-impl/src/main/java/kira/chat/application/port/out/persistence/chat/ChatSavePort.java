package kira.chat.application.port.out.persistence.chat;

import kira.chat.domain.chat.Chat;

public interface ChatSavePort {
    Chat save(Chat chat);
}
