package kira.chat.adapter.out.persistence.chat;

import common.domain.entity.Id;
import kira.chat.application.port.out.persistence.chat.ChatLoadPort;
import kira.chat.application.port.out.persistence.chat.ChatSavePort;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.chat.Participants;
import kira.chat.domain.marker.Course;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class ChatPersistenceAdapter implements ChatLoadPort, ChatSavePort {
    private final ChatRepository repository;

    @Override
    public Optional<Id<Chat>> loadChatId(Participants participants, Id<Course> courseId) {
        return repository
                .findIdByParticipantsIdsAndCourseId(
                        courseId.value(),
                        participants.firstUser().value(),
                        participants.secondUser().value())
                .map(Id::of);
    }

    @Override
    public Optional<Chat> findById(Id<Chat> chatId) {
        return repository.findById(chatId.value()).map(ChatMapper::toDomain);
    }

    @Override
    public Chat save(Chat chat) {
        var entity = ChatMapper.toEntity(chat);
        var savedEntity = repository.save(entity);
        return ChatMapper.toDomain(savedEntity);
    }
}
