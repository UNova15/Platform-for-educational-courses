package kira.infrastructure.api;

public interface AccessTokenDecoder {
    TokenPayload parseAccessToken(String token);
}
