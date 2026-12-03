package br.com.healthplanner.back.auth.config;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

// Tokens encerrados pelo /logout, guardados até expirarem. Fica em memória:
// reiniciar a API "esquece" os logouts, mas os tokens ainda expiram em 1 h.
@Component
public class TokensRevogados {

    private final Map<String, Instant> revogados = new ConcurrentHashMap<>();

    public void revogar(String jti, Instant expiraEm) {
        Instant agora = Instant.now();
        revogados.values().removeIf(expiracao -> expiracao.isBefore(agora));
        revogados.put(jti, expiraEm);
    }

    public boolean revogado(String jti) {
        return jti != null && revogados.containsKey(jti);
    }
}
