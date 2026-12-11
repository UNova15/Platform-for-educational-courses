package kira.chat.adapter.bridge.valkeystomp;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.annotation.EnableRedisListeners;

@EnableRedisListeners
@Configuration(proxyBeanMethods = false)
public class ValkeyListenerConfig {}
