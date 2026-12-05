package kira.chat.adapter.in.websocket;

import common.domain.entity.Id;
import jakarta.validation.Valid;
import jakarta.validation.constraints.PositiveOrZero;
import kira.chat.application.port.in.usecase.ReadMessagesUseCase;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Message;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
@RequiredArgsConstructor
public class ReadMessageHandler {
    private final ReadMessagesUseCase readMessagesUseCase;

    public record ReadMessageRequest(@PositiveOrZero long upToMessageId) {}

    @MessageMapping("/chat/{chatId}/messages/read")
    public void handleReadMessage(
            @Valid @Payload ReadMessageRequest request,
            @DestinationVariable("chatId") long chatId,
            Principal principal) {

        Id<User> userId = Id.of(Long.parseLong(principal.getName()));
        Id<Chat> mappedChatId = Id.of(chatId);
        Id<Message> messageId = Id.of(request.upToMessageId());

        readMessagesUseCase.readMessages(userId, mappedChatId, messageId);
    }
}
