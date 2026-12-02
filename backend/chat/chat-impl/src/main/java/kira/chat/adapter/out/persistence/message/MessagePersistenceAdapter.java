package kira.chat.adapter.out.persistence.message;

import kira.chat.application.port.out.persistence.message.MessageSavePort;
import kira.chat.domain.message.Message;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class MessagePersistenceAdapter implements MessageSavePort {
    private final MessageRepository repository;

    @Override
    public Message save(Message message) {
        var entity = MessageMapper.toEntity(message);
        var savedEntity = repository.save(entity);
        return MessageMapper.toDomain(savedEntity);
    }
}
