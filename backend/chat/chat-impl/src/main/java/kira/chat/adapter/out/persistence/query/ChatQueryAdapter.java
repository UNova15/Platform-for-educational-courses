package kira.chat.adapter.out.persistence.query;

import common.domain.entity.Id;
import java.util.List;
import kira.chat.application.port.in.query.ChatsResponse;
import kira.chat.application.port.out.query.ChatQueryPort;
import kira.chat.domain.marker.Course;
import kira.chat.domain.marker.User;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class ChatQueryAdapter implements ChatQueryPort {
    private final JdbcClient dbClient;

    @Override
    public List<ChatsResponse> findChatsByUserIdAndCourseId(Id<User> userId, Id<Course> courseId) {
        return dbClient.sql("""
            WITH user_chats AS (
                SELECT c.id AS chat_id,
                    CASE
                        WHEN c.first_user_id = :userId THEN c.second_user_id
                        ELSE c.first_user_id
                    END AS counterpart_id
                FROM chat.chats c
                WHERE c.course_id = :courseId
                AND (
                    c.first_user_id = :userId
                    OR c.second_user_id = :userId
                    )
                )
            SELECT
                uc.chat_id,
                uc.counterpart_id,
                last_message.id AS last_message_id,
                last_message.text AS last_message_text,
                last_message.sent_at AS last_message_sent_at,
                first_unread.id AS first_unread_message_id
                FROM user_chats uc
                LEFT JOIN LATERAL (
                    SELECT m.id, m.text, m.sent_at
                    FROM chat.messages m
                    WHERE m.chat_id = uc.chat_id
                    ORDER BY m.id DESC
                LIMIT 1
                ) last_message ON TRUE
                LEFT JOIN LATERAL (
                SELECT m.id
                FROM chat.messages m
                    WHERE m.chat_id = uc.chat_id
                        AND m.sender_id = uc.counterpart_id
                        AND m.is_read = FALSE
                        ORDER BY m.id ASC
                        LIMIT 1
                ) first_unread ON TRUE
            ORDER BY last_message.id DESC NULLS LAST, uc.chat_id DESC
            """)
                .param("courseId", courseId.value())
                .param("userId", userId.value())
                .query(ChatsResponse.class)
                .list();
    }
}
