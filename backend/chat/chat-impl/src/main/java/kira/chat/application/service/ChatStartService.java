package kira.chat.application.service;

import common.application.exception.ResourceAccessDeniedException;
import common.domain.entity.Id;
import kira.chat.application.port.in.usecase.StartChatUseCase;
import kira.chat.application.port.out.external.CourseProviderPort;
import kira.chat.application.port.out.external.EnrollmentProviderPort;
import kira.chat.application.port.out.persistence.chat.ChatLoadPort;
import kira.chat.application.port.out.persistence.chat.ChatSavePort;
import kira.chat.domain.ChatAggregateType;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.chat.Participants;
import kira.chat.domain.marker.Course;
import kira.chat.domain.marker.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ChatStartService implements StartChatUseCase {
    private final EnrollmentProviderPort enrollmentProviderPort;
    private final CourseProviderPort courseProviderPort;

    private final ChatSavePort savePort;
    private final ChatLoadPort loadPort;

    @Override
    public Id<Chat> handleStartChat(Id<User> senderId, Id<User> recipient, Id<Course> courseId) {
        checkAccess(senderId, recipient, courseId);
        // хранит нормализованные id получателя и отправителя
        var participants = Participants.of(senderId, recipient);

        return loadPort.loadChatId(participants, courseId).orElseGet(() -> {
            var chat = Chat.create(participants, courseId);
            return savePort.save(chat).chatId();
        });
    }

    private void checkAccess(Id<User> senderId, Id<User> recipient, Id<Course> courseId) {
        if (!isValidStudentAndTeacher(senderId, recipient, courseId)
                && !isValidStudentAndTeacher(recipient, senderId, courseId)) {
            throw new ResourceAccessDeniedException(ChatAggregateType.CHAT, "Access to chat denied")
                    .withContext("courseId", courseId.value());
        }
    }

    private boolean isValidStudentAndTeacher(Id<User> studentId, Id<User> teacherId, Id<Course> courseId) {
        return enrollmentProviderPort.isUserEnrolled(studentId, courseId)
                && courseProviderPort.isUserManaged(teacherId, courseId);
    }
}
