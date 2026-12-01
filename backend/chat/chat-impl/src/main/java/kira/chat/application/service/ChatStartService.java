package kira.chat.application.service;

import common.application.exception.ResourceAccessDeniedException;
import common.domain.entity.Id;
import kira.chat.application.port.in.StartChatUseCase;
import kira.chat.application.port.out.ChatLoadPort;
import kira.chat.application.port.out.ChatSavePort;
import kira.chat.application.port.out.CourseProviderPort;
import kira.chat.application.port.out.EnrollmentProviderPort;
import kira.chat.domain.Chat;
import kira.chat.domain.ChatAggregateType;
import kira.chat.domain.Course;
import kira.chat.domain.User;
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

        if (!isValidStudentAndTeacher(senderId, recipient, courseId)
                && !isValidStudentAndTeacher(recipient, senderId, courseId)) {
            throw new ResourceAccessDeniedException(ChatAggregateType.CHAT, "Access to chat denied")
                    .withContext("courseId", courseId.value());
        }

        // хранит нормализованные id получателя и отправителя
        var chat = Chat.create(senderId, recipient, courseId);

        return loadPort.loadChatId(chat).orElseGet(() -> savePort.save(chat).chatId());
    }

    private boolean isValidStudentAndTeacher(Id<User> studentId, Id<User> teacherId, Id<Course> courseId) {
        return enrollmentProviderPort.isUserEnrolled(studentId, courseId)
                && courseProviderPort.isUserManaged(teacherId, courseId);
    }
}
