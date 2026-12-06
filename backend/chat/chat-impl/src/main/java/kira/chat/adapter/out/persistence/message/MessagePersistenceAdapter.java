package kira.chat.adapter.out.persistence.message;

import common.domain.entity.Id;
import kira.chat.application.port.out.persistence.message.MarkMessageReadPort;
import kira.chat.application.port.out.persistence.message.MessageExistsPort;
import kira.chat.application.port.out.persistence.message.MessageSavePort;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Message;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class MessagePersistenceAdapter implements MessageSavePort, MessageExistsPort, MarkMessageReadPort {
    private final MessageRepository repository;

    @Override
    public Message save(Message message) {
        var entity = MessageMapper.toEntity(message);
        var savedEntity = repository.save(entity);
        return MessageMapper.toDomain(savedEntity);
    }

    @Override
    public boolean isExistsMessageByIdAndChatId(Id<Chat> messageId, Id<Message> chatId) {
        return repository.existsByIdAndChatId(messageId.value(), chatId.value());
    }

    @Override
    public void markIncomingMessagesReadThrough(Id<Chat> chatId, Id<User> readerId, Id<Message> upToMessageId) {
        repository.updateMessagesReadStatus(chatId.value(), readerId.value(), upToMessageId.value());
    }
}
