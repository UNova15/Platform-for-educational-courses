package kira.chat.adapter.in.websocket;

import common.domain.entity.Id;
import kira.chat.application.port.in.SendMessageUseCase;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Text;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
@RequiredArgsConstructor
public class SendMessageWebSocketHandler {
    private final SendMessageUseCase sendMessageUseCase;

    public record SendMessageRequest(String text) {}

    @MessageMapping("/chat/{chatId}/send")
    public void handleSendMessage(
            @Payload SendMessageRequest request, @DestinationVariable("chatId") long chatIdValue, Principal principal) {
        Id<User> senderId = Id.of(Long.parseLong(principal.getName()));
        Id<Chat> chatId = Id.of(chatIdValue);
        Text text = Text.of(request.text());

        sendMessageUseCase.send(chatId, senderId, text);
    }
}
