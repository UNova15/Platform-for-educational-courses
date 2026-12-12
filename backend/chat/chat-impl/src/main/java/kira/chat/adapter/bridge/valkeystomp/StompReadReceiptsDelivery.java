package kira.chat.adapter.bridge.valkeystomp;

import kira.chat.adapter.contracts.ReadReceiptEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class StompReadReceiptsDelivery {
    private static final String DESTINATION_ADDRESS = "/queue/chat/read-receipts";
    private final SimpMessagingTemplate template;

    record ReceiptResponse(long readerId, long chatId, long upToMessageId) {}

    void sendReadReceipt(ReadReceiptEvent receipts) {
        var name = String.valueOf(receipts.recipientId());

        var mappedReceipt = StompMessageMapper.toReceiptResponse(receipts);
        template.convertAndSendToUser(name, DESTINATION_ADDRESS, mappedReceipt);
    }
}
