package kira.chat.domain.chat;

import common.domain.entity.Id;
import common.domain.exception.DomainValidationException;
import kira.chat.domain.ChatAggregateType;
import kira.chat.domain.marker.Course;
import kira.chat.domain.marker.User;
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

    public Id<User> counterpartOf(Id<User> userId) {
        if (userId.equals(participants.firstUser())) return participants.secondUser();
        if (userId.equals(participants.secondUser())) return participants.firstUser();
        throw new DomainValidationException("The user is not a participant in the chat", ChatAggregateType.CHAT);
    }

    public void verifyCounterpart(Id<User> userId) {
        if (!userId.equals(participants.firstUser()) && !userId.equals(participants.secondUser())) {
            throw new DomainValidationException("The user is not a participant in the chat", ChatAggregateType.CHAT);
        }
    }
}
