package kira.chat.adapter.out.websocket;

import java.time.Instant;

public record MessageToSend(long id, long chatId, long senderId, String text, Instant sentAt) {}
