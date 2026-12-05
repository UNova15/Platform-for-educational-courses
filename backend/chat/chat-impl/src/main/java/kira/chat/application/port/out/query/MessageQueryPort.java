package kira.chat.application.port.out.query;

import common.domain.entity.Id;
import kira.chat.application.port.in.query.MessagesPaginatedResponse;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.message.Message;

import java.util.List;

public interface MessageQueryPort {
    List<MessagesPaginatedResponse> findMessagesAfterByChatId(Id<Chat> chatId, Id<Message> messageId, long limit);

    List<MessagesPaginatedResponse> findMessagesBeforeByChatId(Id<Chat> chatId, Id<Message> messageId, long limit);

    List<MessagesPaginatedResponse> findMessagesByChatId(Id<Chat> chatId, long limit);
}
