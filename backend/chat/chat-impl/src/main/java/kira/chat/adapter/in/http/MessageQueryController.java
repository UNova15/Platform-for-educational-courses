package kira.chat.adapter.in.http;

import common.adapter.CursorResponse;
import common.application.exception.RuleConflictException;
import common.domain.entity.Id;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.security.Principal;
import kira.chat.application.port.in.query.MessageQueries;
import kira.chat.application.port.in.query.MessagesPaginatedResponse;
import kira.chat.domain.ChatAggregateType;
import kira.chat.domain.chat.Chat;
import kira.chat.domain.marker.User;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class MessageQueryController {
    private final MessageRequestFactory factory;
    private final MessageQueries queries;

    @GetMapping("/chats/{chatId}/messages")
    public CursorResponse<MessagesPaginatedResponse, Long> getMessages(
            @PathVariable("chatId") long chatId,
            @RequestParam(value = "before", required = false) Long beforeMessageId,
            @RequestParam(value = "after", required = false) Long afterMessageId,
            @RequestParam(value = "limit", required = false, defaultValue = "50") @Max(50) @Min(1) Integer limit,
            Principal principal) {

        if (beforeMessageId != null && afterMessageId != null) {
            throw new RuleConflictException("Incorrect request params", ChatAggregateType.MESSAGE);
        }

        Id<User> userId = Id.of(Long.parseLong(principal.getName()));
        Id<Chat> mappedChatId = Id.of(chatId);

        var request = factory.create(beforeMessageId, afterMessageId, userId, mappedChatId, limit);
        return queries.findUsersMessages(request);
    }
}
