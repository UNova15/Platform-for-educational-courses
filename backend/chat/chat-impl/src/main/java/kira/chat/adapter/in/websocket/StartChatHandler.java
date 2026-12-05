package kira.chat.adapter.in.websocket;

import common.domain.entity.Id;
import jakarta.validation.Valid;
import jakarta.validation.constraints.PositiveOrZero;
import kira.chat.application.port.in.usecase.StartChatUseCase;
import kira.chat.domain.marker.Course;
import kira.chat.domain.marker.User;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
@RequiredArgsConstructor
public class StartChatHandler {
    private final StartChatUseCase startChatUseCase;

    public record ChatStartResponse(long chatId) {}

    public record ChatStartRequest(
            @PositiveOrZero long recipientId,
            @PositiveOrZero long courseId) {}

    @MessageMapping("/chat/start")
    @SendToUser("/queue/chat/started")
    public ChatStartResponse handleStartChat(@Valid @Payload ChatStartRequest request, Principal principal) {
        Id<User> senderId = Id.of(Long.parseLong(principal.getName()));
        Id<User> recipientId = Id.of(request.recipientId());
        Id<Course> courseId = Id.of(request.courseId());

        var response = startChatUseCase.handleStartChat(senderId, recipientId, courseId);
        return new ChatStartResponse(response.value());
    }
}
