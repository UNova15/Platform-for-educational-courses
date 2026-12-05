package kira.chat.adapter.in.websocket;

import common.domain.entity.Id;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import kira.chat.application.port.in.usecase.SendMessageUseCase;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Text;
import lombok.RequiredArgsConstructor;
import org.hibernate.validator.constraints.Length;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
@RequiredArgsConstructor
public class SendMessageHandler {
    private final SendMessageUseCase sendMessageUseCase;

    public record SendMessageRequest(
            @NotBlank @Length(max = Text.MAX_TEXT_LENGTH) String text) {}

    @MessageMapping("/chat/{chatId}/send")
    public void handleSendMessage(
            @Valid @Payload SendMessageRequest request,
            @DestinationVariable("chatId") long chatIdValue,
            Principal principal) {

        Id<User> senderId = Id.of(Long.parseLong(principal.getName()));
        Id<Chat> chatId = Id.of(chatIdValue);
        Text text = Text.of(request.text());

        sendMessageUseCase.send(chatId, senderId, text);
    }
}
