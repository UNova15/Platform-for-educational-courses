package kira.chat.adapter.out.persistence.chat;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.experimental.Accessors;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;

@Table(name = "chats", schema = "chat")
@Getter
@Accessors(fluent = true)
@AllArgsConstructor
public class ChatEntity {
    @Id
    private final Long id;

    private final long courseId;
    private final long firstUserId;
    private final long secondUserId;
}
