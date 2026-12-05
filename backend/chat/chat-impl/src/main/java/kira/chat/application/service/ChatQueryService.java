package kira.chat.application.service;

import common.application.exception.ResourceAccessDeniedException;
import common.domain.entity.Id;
import kira.chat.application.port.in.query.ChatQueries;
import kira.chat.application.port.in.query.ChatsResponse;
import kira.chat.application.port.out.external.CourseProviderPort;
import kira.chat.application.port.out.external.EnrollmentProviderPort;
import kira.chat.application.port.out.query.ChatQueryPort;
import kira.chat.domain.ChatAggregateType;
import kira.chat.domain.marker.Course;
import kira.chat.domain.marker.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ChatQueryService implements ChatQueries {
    private final EnrollmentProviderPort enrollmentProviderPort;
    private final CourseProviderPort courseProviderPort;
    private final ChatQueryPort queryPort;

    @Override
    public List<ChatsResponse> findUsersChats(Id<User> userId, Id<Course> courseId) {
        checkAccess(userId, courseId);

        return queryPort.findChatsByUserIdAndCourseId(userId, courseId);
    }

    private void checkAccess(Id<User> userId, Id<Course> courseId) {
        if (!enrollmentProviderPort.isUserEnrolled(userId, courseId)
                && !courseProviderPort.isUserManaged(userId, courseId)) {
            throw new ResourceAccessDeniedException(ChatAggregateType.CHAT, userId, courseId);
        }
    }
}
