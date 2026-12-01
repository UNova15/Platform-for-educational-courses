package kira.chat.domain;

import common.domain.entity.Id;
import common.domain.exception.DomainValidationException;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.experimental.Accessors;

@Getter
@Accessors(fluent = true)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class Chat {
    private final Id<Chat> chatId;
    private final Id<User> firstUser;
    private final Id<User> secondUser;
    private final Id<Course> courseId;

    public static Chat create(Id<User> firstUser, Id<User> secondUser, Id<Course> courseId) {
        if (firstUser == null || secondUser == null || courseId == null || firstUser.equals(secondUser)) {
            throw new DomainValidationException("Invalid data to create chat", ChatAggregateType.CHAT);
        }

        // канонический порядок; id первого пользователя всегда меньше id второго
        // гарантирует что пара одинаковых пользователей вне зависимости от порядка всегда будут относится к одному и
        // тому же чату без сложных ключей/условий
        Id<User> normalizedFirstUser = Id.of(Math.min(firstUser.value(), secondUser.value()));
        Id<User> normalizedSecondUser = Id.of(Math.max(firstUser.value(), secondUser.value()));

        return new Chat(null, normalizedFirstUser, normalizedSecondUser, courseId);
    }
}
