package kira.chat.application.port.out.external;

import common.domain.entity.Id;
import kira.chat.domain.marker.Course;
import kira.chat.domain.marker.User;

public interface EnrollmentProviderPort {
    boolean isUserEnrolled(Id<User> userId, Id<Course> courseId);
}
