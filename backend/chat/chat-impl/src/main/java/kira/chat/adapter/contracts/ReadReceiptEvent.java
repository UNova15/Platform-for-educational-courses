package kira.chat.adapter.contracts;

public record ReadReceiptEvent(long recipientId, long readerId, long chatId, long upToMessageId) {}
