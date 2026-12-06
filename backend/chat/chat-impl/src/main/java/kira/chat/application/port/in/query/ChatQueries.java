package kira.chat.application.port.in.query;

import common.domain.entity.Id;
import java.util.List;
import kira.chat.domain.marker.Course;
import kira.chat.domain.marker.User;

public interface ChatQueries {
    List<ChatsResponse> findUsersChats(Id<User> userId, Id<Course> courseId);
}
