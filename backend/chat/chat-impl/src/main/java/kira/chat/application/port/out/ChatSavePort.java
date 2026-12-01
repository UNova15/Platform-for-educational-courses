package kira.chat.application.port.out;

import kira.chat.domain.Chat;

public interface ChatSavePort {
    Chat save(Chat chat);
}
