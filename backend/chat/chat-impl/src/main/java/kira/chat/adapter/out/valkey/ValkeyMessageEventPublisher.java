package kira.chat.adapter.out.valkey;

import common.domain.entity.Id;
import kira.chat.adapter.contracts.ChatEventChannels;
import kira.chat.application.port.out.send.MessageSenderPort;
import kira.chat.application.port.out.send.ReadReceiptsSenderPort;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Message;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
@RequiredArgsConstructor
public class ValkeyMessageEventPublisher implements MessageSenderPort, ReadReceiptsSenderPort {
    private final ObjectMapper objectMapper;
    private final StringRedisTemplate redis;

    @Override
    public void sendToBoth(Message message, Id<User> senderId, Id<User> recipientId) {
        var dto = EventMapper.toMessageEvent(message, senderId, recipientId);

        String raw = objectMapper.writeValueAsString(dto);
        redis.convertAndSend(ChatEventChannels.MESSAGE, raw);
    }

    @Override
    public void sendReadReceipt(Id<User> recipientId, Id<User> readerId, Id<Chat> chatId, Id<Message> upToMessageId) {
        var dto = EventMapper.toReadReceiptDto(recipientId, readerId, chatId, upToMessageId);

        String raw = objectMapper.writeValueAsString(dto);
        redis.convertAndSend(ChatEventChannels.READ_RECEIPT, raw);
    }
}
