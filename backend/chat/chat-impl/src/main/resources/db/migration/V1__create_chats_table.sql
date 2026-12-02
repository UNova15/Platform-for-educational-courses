CREATE TABLE chat.chats
(
    id             BIGSERIAL NOT NULL PRIMARY KEY,
    course_id      BIGINT    NOT NULL,
    first_user_id  BIGINT    NOT NULL CHECK ( first_user_id < second_user_id ),
    second_user_id BIGINT    NOT NULL,
    UNIQUE (course_id, first_user_id, second_user_id)
);

/*
 Используется канонический порядок id пользователей: first user < second user
 Позволяет определять верный порядок не зная ролей пользователей
 */