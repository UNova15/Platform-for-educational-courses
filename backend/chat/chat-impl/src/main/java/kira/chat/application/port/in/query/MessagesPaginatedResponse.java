package kira.chat.application.port.in.query;

import java.time.Instant;

public record MessagesPaginatedResponse(
        long messageId, long chatId, long senderId, String text, boolean isRead, Instant sentAt) {}
