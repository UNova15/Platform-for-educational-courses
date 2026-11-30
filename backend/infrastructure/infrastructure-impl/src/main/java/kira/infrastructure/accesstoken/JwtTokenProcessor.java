package kira.infrastructure.accesstoken;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import kira.infrastructure.api.AccessTokenDecoder;
import kira.infrastructure.api.AccessTokenGenerator;
import kira.infrastructure.api.TokenPayload;
import kira.infrastructure.exceptions.TokenDecodeException;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Date;

@RequiredArgsConstructor(access = AccessLevel.PRIVATE)
class JwtTokenProcessor implements AccessTokenDecoder, AccessTokenGenerator {
    private final SecretKey key;
    private final Duration expirationTime;

    public static JwtTokenProcessor createWithKey(String key, Duration expirationTime) {
        return new JwtTokenProcessor(Keys.hmacShaKeyFor(key.getBytes(StandardCharsets.UTF_8)), expirationTime);
    }

    @Override
    public TokenPayload parseAccessToken(String token) {
        try {
            Claims parsedToken = Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            return new TokenPayload(Long.parseLong(parsedToken.getSubject()), parsedToken.get("login", String.class));

        } catch (JwtException | IllegalArgumentException exception) {
            throw new TokenDecodeException(token);
        }
    }

    @Override
    public String generateAccessToken(long id, String login) {
        return Jwts.builder()
                .subject(String.valueOf(id))
                .claim("login", login)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + expirationTime.toMillis()))
                .signWith(key, Jwts.SIG.HS256)
                .compact();
    }
}
