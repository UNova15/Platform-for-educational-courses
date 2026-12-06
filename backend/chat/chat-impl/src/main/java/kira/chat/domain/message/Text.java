package kira.chat.domain.message;

import common.domain.exception.ValueObjectValidationException;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.experimental.Accessors;

@Getter
@Accessors(fluent = true)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class Text {
    public static final int MAX_TEXT_LENGTH = 4000;
    private final String value;

    public static Text of(String text) {
        if (text == null || text.isBlank() || text.length() >= MAX_TEXT_LENGTH) {
            throw new ValueObjectValidationException("Incorrect data to create message text");
        }
        return new Text(text);
    }
}
