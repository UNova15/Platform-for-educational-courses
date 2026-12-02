package kira.chat.adapter.out.external;

import common.domain.entity.Id;
import kira.chat.application.port.out.external.CourseProviderPort;
import kira.chat.domain.marker.Course;
import kira.chat.domain.marker.User;
import kira.course.api.CheckOwnerQuery;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class CourseApiAdapter implements CourseProviderPort {
    private final CheckOwnerQuery checkOwnerQuery;

    @Override
    public boolean isUserManaged(Id<User> userId, Id<Course> courseId) {
        return checkOwnerQuery.isTeacherCourseOwner(userId.value(), courseId.value());
    }
}
