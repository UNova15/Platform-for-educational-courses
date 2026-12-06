package kira.chat;

import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.jdbc.repository.config.EnableJdbcRepositories;

@Configuration(proxyBeanMethods = false)
@ComponentScan(basePackages = "kira.chat")
@EnableJdbcRepositories(basePackages = "kira.chat.adapter.out.persistence")
public class ChatModuleConfig {}
