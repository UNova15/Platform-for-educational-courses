package kira.chat.adapter.out.persistence.query;

import common.domain.entity.Id;
import java.util.List;
import kira.chat.application.port.in.query.MessagesPaginatedResponse;
import kira.chat.application.port.out.query.MessageQueryPort;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.message.Message;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class MessageQueryAdapter implements MessageQueryPort {
    private final JdbcClient dbClient;

    // при рефакторинге реализовать единый динамический sql запрос
    @Override
    public List<MessagesPaginatedResponse> findMessagesAfterByChatId(
            Id<Chat> chatId, Id<Message> messageId, long limit) {
        long limitPlusOne = limit + 1;

        return dbClient.sql("""
            SELECT id AS messageId ,sender_id,text,is_read,sent_at FROM chat.messages
            WHERE chat_id = :chatId
            AND id > :messageId
            ORDER BY id ASC LIMIT :limit
            """)
                .param("chatId", chatId.value())
                .param("messageId", messageId.value())
                .param("limit", limitPlusOne)
                .query(MessagesPaginatedResponse.class)
                .list();
    }

    @Override
    public List<MessagesPaginatedResponse> findMessagesBeforeByChatId(
            Id<Chat> chatId, Id<Message> messageId, long limit) {
        long limitPlusOne = limit + 1;

        return dbClient.sql("""
            SELECT id AS messageId ,sender_id,text,is_read,sent_at FROM chat.messages
            WHERE chat_id = :chatId
            AND id < :messageId
            ORDER BY id DESC LIMIT :limit
            """)
                .param("chatId", chatId.value())
                .param("messageId", messageId.value())
                .param("limit", limitPlusOne)
                .query(MessagesPaginatedResponse.class)
                .list();
    }

    @Override
    public List<MessagesPaginatedResponse> findMessagesByChatId(Id<Chat> chatId, long limit) {
        long limitPlusOne = limit + 1;

        return dbClient.sql("""
            SELECT id AS messageId ,sender_id,text,is_read,sent_at FROM chat.messages
            WHERE chat_id = :chatId
            ORDER BY id DESC LIMIT :limit
            """)
                .param("chatId", chatId.value())
                .param("limit", limitPlusOne)
                .query(MessagesPaginatedResponse.class)
                .list();
    }
}
