package kira.chat.adapter.bridge.valkeystomp;

import kira.chat.adapter.contracts.ChatMessageEvent;
import kira.chat.adapter.contracts.ReadReceiptEvent;

public class StompMessageMapper {

    static StompMessageDelivery.MessageResponse toMessageResponse(ChatMessageEvent event) {
        return new StompMessageDelivery.MessageResponse(
                event.id(), event.chatId(), event.senderId(), event.text(), event.sentAt());
    }

    static StompReadReceiptsDelivery.ReceiptResponse toReceiptResponse(ReadReceiptEvent event) {
        return new StompReadReceiptsDelivery.ReceiptResponse(event.readerId(), event.chatId(), event.upToMessageId());
    }
}
