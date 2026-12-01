package kira.chat.application.port.in;

import common.domain.entity.Id;
import kira.chat.domain.Chat;
import kira.chat.domain.Course;
import kira.chat.domain.User;

public interface StartChatUseCase {
    Id<Chat> handleStartChat(Id<User> senderId, Id<User> recipient, Id<Course> courseId);
}
