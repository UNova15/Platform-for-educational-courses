package kira.chat.application.port.out.persistence.chat;

import common.domain.entity.Id;
import java.util.Optional;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.chat.Participants;
import kira.chat.domain.marker.Course;

public interface ChatLoadPort {
    Optional<Id<Chat>> loadChatId(Participants participants, Id<Course> courseId);

    Optional<Chat> findById(Id<Chat> chatId);
}
