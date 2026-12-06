package kira.chat.adapter.out.persistence.chat;

import common.domain.entity.Id;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.chat.Participants;

public class ChatMapper {

    public static Chat toDomain(ChatEntity entity) {
        return Chat.restore(
                Id.of(entity.id()),
                Participants.of(Id.of(entity.firstUserId()), Id.of(entity.secondUserId())),
                Id.of(entity.courseId()));
    }

    public static ChatEntity toEntity(Chat chat) {
        Long chatId = chat.chatId() == null ? null : chat.chatId().value();
        return new ChatEntity(
                chatId,
                chat.courseId().value(),
                chat.participants().firstUser().value(),
                chat.participants().secondUser().value());
    }
}
