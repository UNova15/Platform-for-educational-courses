package kira.chat.application.port.out.query;

import common.domain.entity.Id;
import kira.chat.application.port.in.query.ChatsResponse;
import kira.chat.domain.marker.Course;
import kira.chat.domain.marker.User;

import java.util.List;

public interface ChatQueryPort {
    List<ChatsResponse> findChatsByUserIdAndCourseId(Id<User> userId, Id<Course> courseId);
}
