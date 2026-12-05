package kira.chat.adapter.out.websocket;

import common.domain.entity.Id;
import kira.chat.application.port.out.send.MessageSenderPort;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Message;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@RequiredArgsConstructor
public class MessageSenderAdapter implements MessageSenderPort {
    private static final String DESTINATION_ADDRESS = "/queue/chat/messages";
    private final SimpMessagingTemplate template;

    record MessageToSend(long id, long chatId, long senderId, String text, Instant sentAt) {}

    @Override
    public void sendToBoth(Message message, Id<User> senderId, Id<User> recipientId) {
        var recipientName = String.valueOf(recipientId.value());
        var senderName = String.valueOf(senderId.value());

        MessageToSend messageToSend = MessageMapper.mapToMessageToSend(message);
        template.convertAndSendToUser(recipientName, DESTINATION_ADDRESS, messageToSend);
        template.convertAndSendToUser(senderName, DESTINATION_ADDRESS, messageToSend);
    }
}
