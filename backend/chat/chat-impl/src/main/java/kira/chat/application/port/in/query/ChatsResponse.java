package kira.chat.application.port.in.query;

import java.time.Instant;

public record ChatsResponse(
        long chatId,
        long counterpartId,
        Long lastMessageId,
        long firstUnreadMessageId,
        String lastMessageText,
        Instant timeOfSendingLastMessage) {}
