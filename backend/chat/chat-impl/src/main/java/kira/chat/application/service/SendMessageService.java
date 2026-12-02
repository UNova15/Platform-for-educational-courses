package kira.chat.application.service;

import common.application.exception.ResourceAccessDeniedException;
import common.domain.entity.Id;
import kira.chat.application.port.in.SendMessageUseCase;
import kira.chat.application.port.out.persistence.chat.ChatLoadPort;
import kira.chat.application.port.out.persistence.message.MessageSavePort;
import kira.chat.application.port.out.send.MessageSenderPort;
import kira.chat.domain.ChatAggregateType;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Message;
import kira.chat.domain.message.Text;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class SendMessageService implements SendMessageUseCase {
    private final ChatLoadPort chatLoadPort;
    private final MessageSavePort messageSavePort;
    private final MessageSenderPort messageSenderPort;

    @Override
    public void send(Id<Chat> chatId, Id<User> senderId, Text text) {
        Chat chat = chatLoadPort
                .findById(chatId)
                // защита от переборов id
                .orElseThrow(() -> new ResourceAccessDeniedException(ChatAggregateType.CHAT, senderId, chatId));

        // проверка принадлежности отправителя к чату и поиск второго участника
        Id<User> recipientId = chat.participants().counterpartOf(senderId);

        var message = Message.create(chatId, senderId, text);
        var savedMessage = messageSavePort.save(message);

        messageSenderPort.sendToBoth(savedMessage, senderId, recipientId);
    }
}
