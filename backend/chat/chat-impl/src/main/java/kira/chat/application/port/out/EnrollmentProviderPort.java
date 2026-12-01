package kira.chat.application.port.out;

import common.domain.entity.Id;
import kira.chat.domain.Course;
import kira.chat.domain.User;

public interface EnrollmentProviderPort {
    boolean isUserEnrolled(Id<User> userId, Id<Course> courseId);
}
