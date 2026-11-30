CREATE TABLE chat.chats
(
    id         BIGSERIAL NOT NULL PRIMARY KEY,
    course_id  BIGINT    NOT NULL,
    teacher_id BIGINT    NOT NULL,
    student_id BIGINT    NOT NULL
);
