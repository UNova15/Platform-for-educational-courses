package kira.chat.infrastructure;

import common.domain.exception.BaseApplicationException;

public class MessageDeliveryException extends BaseApplicationException {
    public MessageDeliveryException(String message) {
        super(message);
    }
}
