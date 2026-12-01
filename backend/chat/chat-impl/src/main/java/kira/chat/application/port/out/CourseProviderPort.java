package kira.chat.application.port.out;

import common.domain.entity.Id;
import kira.chat.domain.Course;
import kira.chat.domain.User;

public interface CourseProviderPort {
    boolean isUserManaged(Id<User> userId, Id<Course> courseId);
}
