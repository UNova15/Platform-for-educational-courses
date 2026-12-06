package kira.chat.adapter.out.persistence.message;

import org.springframework.data.jdbc.repository.query.Modifying;
import org.springframework.data.jdbc.repository.query.Query;
import org.springframework.data.repository.CrudRepository;
import org.springframework.data.repository.query.Param;

public interface MessageRepository extends CrudRepository<MessageEntity, Long> {
    boolean existsByIdAndChatId(Long id, long chatId);

    @Modifying
    @Query("""
        UPDATE chat.messages SET is_read = TRUE
        WHERE chat_id = :chatId
        AND sender_id <> :readerId
        AND id <= :upToMessageId
        AND is_read = FALSE
        """)
    int updateMessagesReadStatus(
            @Param("chatId") long chatId, @Param("readerId") long readerId, @Param("upToMessageId") long upToMessageId);
}
