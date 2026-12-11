package kira.chat.application.service;

import common.application.exception.ResourceAccessDeniedException;
import common.domain.entity.Id;
import kira.chat.application.port.in.usecase.ReadMessagesUseCase;
import kira.chat.application.port.out.persistence.chat.ChatLoadPort;
import kira.chat.application.port.out.persistence.message.MarkMessageReadPort;
import kira.chat.application.port.out.persistence.message.MessageExistsPort;
import kira.chat.application.port.out.send.ReadReceiptsSenderPort;
import kira.chat.domain.ChatAggregateType;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Message;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ReadMessageService implements ReadMessagesUseCase {
    private final ChatLoadPort chatLoadPort;
    private final MessageExistsPort messageExistsPort;
    private final MarkMessageReadPort markMessageReadPort;
    private final ReadReceiptsSenderPort readReceiptsSenderPort;

    @Override
    public void readMessages(Id<User> readerId, Id<Chat> chatId, Id<Message> upToMessageId) {
        var chat = chatLoadPort
                .findById(chatId)
                // защита от переборов id
                .orElseThrow(() -> new ResourceAccessDeniedException(ChatAggregateType.CHAT, readerId, chatId));

        Id<User> recipientId = chat.counterpartOf(readerId);

        boolean isExists = messageExistsPort.isExistsMessageByIdAndChatId(chatId, upToMessageId);
        if (!isExists) {
            // защита от переборов id
            throw new ResourceAccessDeniedException(ChatAggregateType.MESSAGE, readerId, upToMessageId);
        }

        markMessageReadPort.markIncomingMessagesReadThrough(chatId, readerId, upToMessageId);
        readReceiptsSenderPort.sendReadReceipt(recipientId, readerId, chatId, upToMessageId);
    }
}
