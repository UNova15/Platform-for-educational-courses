package kira.chat.domain.chat;

import common.domain.entity.Id;
import common.domain.exception.DomainValidationException;
import kira.chat.domain.ChatAggregateType;
import kira.chat.domain.marker.Course;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.experimental.Accessors;

@Getter
@Accessors(fluent = true)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class Chat {
    private final Id<Chat> chatId;
    private final Participants participants;
    private final Id<Course> courseId;

    public static Chat create(Participants participants, Id<Course> courseId) {
        if (participants == null || courseId == null) {
            throw new DomainValidationException("Invalid data to create chat", ChatAggregateType.CHAT);
        }
        return new Chat(null, participants, courseId);
    }

    public static Chat restore(Id<Chat> chatId, Participants participants, Id<Course> courseId) {
        return new Chat(chatId, participants, courseId);
    }
}
