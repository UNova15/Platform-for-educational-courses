package kira.chat.domain;

import common.domain.entity.AggregateType;

public enum ChatAggregateType implements AggregateType {
    CHAT("chat"),
    MESSAGE("message");

    private final String value;

    ChatAggregateType(String value) {
        this.value = value;
    }

    @Override
    public String value() {
        return value;
    }
}
