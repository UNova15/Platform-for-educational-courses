package kira.chat.application.port.out.persistence.chat;

import common.domain.entity.Id;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.chat.Participants;
import kira.chat.domain.marker.Course;

import java.util.Optional;

public interface ChatLoadPort {
    Optional<Id<Chat>> loadChatId(Participants participants, Id<Course> courseId);

    Optional<Chat> findById(Id<Chat> chatId);
}
