package kira.chat.application.port.in.usecase;

import common.domain.entity.Id;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.Course;
import kira.chat.domain.marker.User;

public interface StartChatUseCase {
    Id<Chat> handleStartChat(Id<User> senderId, Id<User> recipient, Id<Course> courseId);
}
