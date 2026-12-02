package kira.chat.adapter.in.websocket;

import common.domain.entity.Id;
import kira.chat.application.port.in.StartChatUseCase;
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
public class StartChatWebSocketHandler {
    private final StartChatUseCase startChatUseCase;

    public record ChatStartResponse(long chatId) {}

    public record ChatStartRequest(long recipientId, long courseId) {}

    @MessageMapping("/chat/start")
    @SendToUser("/queue/chat")
    public ChatStartResponse handleStartChat(@Payload ChatStartRequest request, Principal principal) {
        Id<User> senderId = Id.of(Long.parseLong(principal.getName()));
        Id<User> recipientId = Id.of(request.recipientId());
        Id<Course> courseId = Id.of(request.courseId());

        var response = startChatUseCase.handleStartChat(senderId, recipientId, courseId);
        return new ChatStartResponse(response.value());
    }
}
