package kira.chat.application.port.in.query;

import common.adapter.CursorResponse;

public interface MessageQueries {
    CursorResponse<MessagesPaginatedResponse, Long> findUsersMessages(MessagePaginatedRequest request);
}
