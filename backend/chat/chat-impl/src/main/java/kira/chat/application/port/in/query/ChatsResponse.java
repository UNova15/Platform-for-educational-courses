package kira.chat.application.port.in.query;

import java.time.Instant;

public record ChatsResponse(
        long chatId,
        long counterpartId,
        long lastUnreadMessageId,
        long lastMessageId,
        Instant timeOfSendingLastMessage) {}
