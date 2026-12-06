package kira.chat.application.port.out.query;

import common.domain.entity.Id;
import java.util.List;
import kira.chat.application.port.in.query.MessagesPaginatedResponse;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.message.Message;

public interface MessageQueryPort {
    List<MessagesPaginatedResponse> findMessagesAfterByChatId(Id<Chat> chatId, Id<Message> messageId, long limit);

    List<MessagesPaginatedResponse> findMessagesBeforeByChatId(Id<Chat> chatId, Id<Message> messageId, long limit);

    List<MessagesPaginatedResponse> findMessagesByChatId(Id<Chat> chatId, long limit);
}
