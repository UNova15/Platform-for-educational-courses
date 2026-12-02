package kira.chat.adapter.out.persistence.message;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.experimental.Accessors;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;

import java.time.Instant;

@Table(name = "messages", schema = "chat")
@Getter
@Accessors(fluent = true)
@AllArgsConstructor
public class MessageEntity {
    @Id
    private final Long id;

    private final long chatId;
    private final long senderId;
    private final String text;
    private final Instant sentAt;
    private final boolean isRead;
}
