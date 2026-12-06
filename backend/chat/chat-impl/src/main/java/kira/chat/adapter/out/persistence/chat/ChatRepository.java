package kira.chat.adapter.out.persistence.chat;

import java.util.Optional;
import org.springframework.data.jdbc.repository.query.Query;
import org.springframework.data.repository.CrudRepository;
import org.springframework.data.repository.query.Param;

public interface ChatRepository extends CrudRepository<ChatEntity, Long> {

    @Query("""
        SELECT id FROM chat.chats
        WHERE course_id = :courseId
                AND first_user_id = :first
                AND second_user_id = :second
        """)
    Optional<Long> findIdByParticipantsIdsAndCourseId(
            @Param("courseId") long courseId, @Param("first") long firstId, @Param("second") long secondId);
}
