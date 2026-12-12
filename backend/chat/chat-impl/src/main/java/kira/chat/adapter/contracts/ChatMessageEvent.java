package kira.chat.adapter.contracts;

import java.time.Instant;

public record ChatMessageEvent(
        long id, long chatId, String text, Instant sentAt, boolean isRead, long senderId, long recipientId) {}
