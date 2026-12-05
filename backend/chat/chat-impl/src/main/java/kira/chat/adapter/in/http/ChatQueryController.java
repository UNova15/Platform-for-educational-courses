package kira.chat.adapter.in.http;

import common.domain.entity.Id;
import kira.chat.application.port.in.query.ChatQueries;
import kira.chat.application.port.in.query.ChatsResponse;
import kira.chat.domain.marker.Course;
import kira.chat.domain.marker.User;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.List;

@RestController
@RequiredArgsConstructor
public class ChatQueryController {
    private final ChatQueries queries;

    @GetMapping("/courses/{courseId}/chats")
    public List<ChatsResponse> getUserChats(@PathVariable("courseId") long courseId, Principal principal) {
        Id<User> userId = Id.of(Long.parseLong(principal.getName()));
        Id<Course> mappedCourseId = Id.of(courseId);

        return queries.findUsersChats(userId, mappedCourseId);
    }
}
