package kira.chat.application.port.out;

import common.domain.entity.Id;
import kira.chat.domain.Chat;

import java.util.Optional;

public interface ChatLoadPort {
    Optional<Id<Chat>> loadChatId(Chat chat);
}
