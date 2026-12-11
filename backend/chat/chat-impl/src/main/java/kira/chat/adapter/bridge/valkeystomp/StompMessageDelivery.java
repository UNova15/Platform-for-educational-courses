package kira.chat.adapter.bridge.valkeystomp;

import kira.chat.adapter.contracts.ChatMessageEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@RequiredArgsConstructor
public class StompMessageDelivery {
    private static final String DESTINATION_ADDRESS = "/queue/chat/messages";
    private final SimpMessagingTemplate template;

    record MessageResponse(long id, long chatId, long senderId, String text, Instant sentAt) {}

    void sendToBoth(ChatMessageEvent message) {
        var recipientName = String.valueOf(message.recipientId());
        var senderName = String.valueOf(message.senderId());

        var mappedMessage = StompMessageMapper.toMessageResponse(message);
        template.convertAndSendToUser(recipientName, DESTINATION_ADDRESS, mappedMessage);
        template.convertAndSendToUser(senderName, DESTINATION_ADDRESS, mappedMessage);
    }
}
