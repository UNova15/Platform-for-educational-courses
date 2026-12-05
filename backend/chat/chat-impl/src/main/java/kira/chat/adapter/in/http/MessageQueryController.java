package kira.chat.adapter.in.http;

import common.adapter.CursorResponse;
import common.domain.entity.Id;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import kira.chat.application.port.in.query.MessagePaginatedRequest;
import kira.chat.application.port.in.query.MessageQueries;
import kira.chat.application.port.in.query.MessagesPaginatedResponse;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import kira.chat.domain.message.Message;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;

@RestController
@RequiredArgsConstructor
public class MessageQueryController {
    private final MessageQueries queries;

    @GetMapping("/chats/{chatId}/messages")
    public CursorResponse<MessagesPaginatedResponse, Long> getMessages(
            @PathVariable("chatId") long chatId,
            @RequestParam(value = "before", required = false) Long beforeMessageId,
            @RequestParam(value = "after", required = false) Long afterMessageId,
            @RequestParam(value = "limit", required = false, defaultValue = "50") @Max(50) @Min(1) Integer limit,
            Principal principal) {

        if (beforeMessageId != null && afterMessageId != null) {
            // TODO сделать другое исключение
            throw new IllegalArgumentException("Incorrect request params");
        }

        Id<User> userId = Id.of(Long.parseLong(principal.getName()));
        Id<Chat> mappedChatId = Id.of(chatId);

        MessagePaginatedRequest request;
        if (beforeMessageId != null) {
            Id<Message> id = Id.of(beforeMessageId);
            request = new MessagePaginatedRequest(
                    mappedChatId, userId, MessagePaginatedRequest.Sorting.BEFORE, id, limit);
        } else if (afterMessageId != null) {
            Id<Message> id = Id.of(afterMessageId);
            request =
                    new MessagePaginatedRequest(mappedChatId, userId, MessagePaginatedRequest.Sorting.AFTER, id, limit);
        } else {
            request = new MessagePaginatedRequest(
                    mappedChatId, userId, MessagePaginatedRequest.Sorting.LATEST, null, limit);
        }

        return queries.findUsersMessages(request);
    }
}
