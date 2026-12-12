package kira.chat.adapter.bridge.valkeystomp;

import kira.chat.adapter.contracts.ChatEventChannels;
import kira.chat.adapter.contracts.ChatMessageEvent;
import kira.chat.adapter.contracts.ReadReceiptEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.annotation.RedisListener;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
@RequiredArgsConstructor
public class ValkeyListenerAdapter {
    private final StompMessageDelivery stompMessageDelivery;
    private final StompReadReceiptsDelivery stompReadReceiptsDelivery;

    private final ObjectMapper objectMapper;

    @RedisListener(topic = ChatEventChannels.MESSAGE)
    void handleMessage(@Payload String raw) {
        var event = objectMapper.readValue(raw, ChatMessageEvent.class);
        stompMessageDelivery.sendToBoth(event);
    }

    @RedisListener(topic = ChatEventChannels.READ_RECEIPT)
    void handleReadReceipt(@Payload String raw) {
        var event = objectMapper.readValue(raw, ReadReceiptEvent.class);
        stompReadReceiptsDelivery.sendReadReceipt(event);
    }
}
