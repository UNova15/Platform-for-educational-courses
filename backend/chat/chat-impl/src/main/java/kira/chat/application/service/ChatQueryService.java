package kira.chat.application.service;

import common.domain.entity.Id;
import java.util.List;
import kira.chat.application.port.in.query.ChatQueries;
import kira.chat.application.port.in.query.ChatsResponse;
import kira.chat.application.port.out.query.ChatQueryPort;
import kira.chat.domain.marker.Course;
import kira.chat.domain.marker.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ChatQueryService implements ChatQueries {
    private final ChatQueryPort queryPort;

    @Override
    public List<ChatsResponse> findUsersChats(Id<User> userId, Id<Course> courseId) {
        return queryPort.findChatsByUserIdAndCourseId(userId, courseId);
    }
}
