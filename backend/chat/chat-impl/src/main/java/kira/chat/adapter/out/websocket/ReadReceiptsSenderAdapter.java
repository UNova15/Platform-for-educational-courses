package kira.chat.adapter.out.websocket;

import common.domain.entity.Id;
import kira.chat.application.port.out.send.ReadReceiptsSenderPort;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Message;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ReadReceiptsSenderAdapter implements ReadReceiptsSenderPort {
    private static final String DESTINATION_ADDRESS = "/queue/chat/read-receipts";
    private final SimpMessagingTemplate template;

    record ReadReceipts(long chatId, long readerId, long upToMessageId) {}

    @Override
    public void sendReadReceipt(Id<User> readerId, Id<Chat> chatId, Id<Message> upToMessageId) {
        var name = String.valueOf(readerId.value());
        var receipts = new ReadReceipts(chatId.value(), readerId.value(), upToMessageId.value());

        template.convertAndSendToUser(name, DESTINATION_ADDRESS, receipts);
    }
}
