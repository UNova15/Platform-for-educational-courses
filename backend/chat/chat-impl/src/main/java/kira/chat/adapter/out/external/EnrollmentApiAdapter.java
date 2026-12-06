package kira.chat.adapter.out.external;

import common.domain.entity.Id;
import kira.chat.application.port.out.external.EnrollmentProviderPort;
import kira.chat.domain.marker.Course;
import kira.chat.domain.marker.User;
import kira.progress.api.EnrollmentStatusQuery;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class EnrollmentApiAdapter implements EnrollmentProviderPort {
    private final EnrollmentStatusQuery enrollmentStatusQuery;

    @Override
    public boolean isUserEnrolled(Id<User> userId, Id<Course> courseId) {
        return enrollmentStatusQuery.isUserEnrolledInCourse(userId.value(), courseId.value());
    }
}
