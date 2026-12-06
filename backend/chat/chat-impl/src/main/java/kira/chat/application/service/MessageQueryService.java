package kira.chat.application.service;

import common.adapter.CursorFactory;
import common.adapter.CursorResponse;
import common.application.exception.ResourceAccessDeniedException;
import common.domain.entity.Id;
import java.util.Comparator;
import java.util.List;
import kira.chat.application.port.in.query.MessagePaginatedRequest;
import kira.chat.application.port.in.query.MessageQueries;
import kira.chat.application.port.in.query.MessagesPaginatedResponse;
import kira.chat.application.port.out.persistence.chat.ChatLoadPort;
import kira.chat.application.port.out.persistence.message.MessageExistsPort;
import kira.chat.application.port.out.query.MessageQueryPort;
import kira.chat.domain.ChatAggregateType;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Message;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class MessageQueryService implements MessageQueries {
    private final ChatLoadPort chatLoadPort;
    private final MessageExistsPort messageExistsPort;
    private final MessageQueryPort messageQueryPort;

    @Override
    public CursorResponse<MessagesPaginatedResponse, Long> findUsersMessages(MessagePaginatedRequest request) {
        var chat = chatLoadPort
                .findById(request.chatId())
                .orElseThrow(() ->
                        new ResourceAccessDeniedException(ChatAggregateType.CHAT, request.userId(), request.chatId()));
        chat.verifyCounterpart(request.userId());

        List<MessagesPaginatedResponse> responses =
                switch (request.pagePosition()) {
                    case AFTER -> {
                        checkAccess(request.chatId(), request.messageId(), request.userId());
                        yield messageQueryPort.findMessagesAfterByChatId(
                                request.chatId(), request.messageId(), request.limit());
                    }

                    case BEFORE -> {
                        checkAccess(request.chatId(), request.messageId(), request.userId());
                        yield messageQueryPort.findMessagesBeforeByChatId(
                                request.chatId(), request.messageId(), request.limit());
                    }

                    case LATEST -> messageQueryPort.findMessagesByChatId(request.chatId(), request.limit());
                };

        var response = CursorFactory.createFrom(responses, MessagesPaginatedResponse::messageId, request.limit());
        response.content().sort(Comparator.comparing(MessagesPaginatedResponse::messageId));
        return response;
        // TODO fix switch case and response sort
    }

    private void checkAccess(Id<Chat> chatId, Id<Message> messageId, Id<User> userId) {
        boolean isMessageRelationshipToChat = messageExistsPort.isExistsMessageByIdAndChatId(chatId, messageId);

        if (!isMessageRelationshipToChat) {
            throw new ResourceAccessDeniedException(ChatAggregateType.MESSAGE, userId, messageId);
        }
    }
}
