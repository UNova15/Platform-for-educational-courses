package kira.chat.domain.chat;

import common.domain.entity.Id;
import common.domain.exception.DomainValidationException;
import common.domain.exception.ValueObjectValidationException;
import kira.chat.domain.ChatAggregateType;
import kira.chat.domain.marker.User;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.experimental.Accessors;

@Getter
@Accessors(fluent = true)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class Participants {
    private final Id<User> firstUser;
    private final Id<User> secondUser;

    public static Participants of(Id<User> firstUser, Id<User> secondUser) {
        if (firstUser == null || secondUser == null || firstUser.equals(secondUser)) {
            throw new ValueObjectValidationException("Invalid data to create chat participants");
        }
        // канонический порядок; id первого пользователя всегда меньше id второго
        // гарантирует что пара одинаковых пользователей вне зависимости от порядка всегда будут относится к одному и
        // тому же чату без сложных запросов/условий
        Id<User> normalizedFirstUser = Id.of(Math.min(firstUser.value(), secondUser.value()));
        Id<User> normalizedSecondUser = Id.of(Math.max(firstUser.value(), secondUser.value()));
        return new Participants(normalizedFirstUser, normalizedSecondUser);
    }

    public Id<User> counterpartOf(Id<User> userId) {
        if (userId.equals(firstUser)) return secondUser;
        if (userId.equals(secondUser)) return firstUser;
        throw new DomainValidationException("The user is not a participant in the chat", ChatAggregateType.CHAT);
    }
}
