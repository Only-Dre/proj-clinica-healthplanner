package br.com.healthplanner.back.auth.filter;

import java.io.IOException;
import java.util.List;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import br.com.healthplanner.back.auth.config.JwtUtil;
import br.com.healthplanner.back.auth.config.TokensRevogados;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

// Lê "Authorization: Bearer <token>" e, se o token for válido, marca a
// requisição como autenticada. Sem token válido a requisição segue anônima e
// o SecurityConfig responde 401 nas rotas protegidas.
public class JwtFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;
    private final TokensRevogados tokensRevogados;

    public JwtFilter(JwtUtil jwtUtil, TokensRevogados tokensRevogados) {
        this.jwtUtil = jwtUtil;
        this.tokensRevogados = tokensRevogados;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String token = extrairToken(request);
        if (token != null) {
            Claims claims = jwtUtil.validar(token);
            if (claims != null && !tokensRevogados.revogado(claims.getId())) {
                String perfil = claims.get("perfil", String.class);
                var autenticacao = new UsernamePasswordAuthenticationToken(claims.getSubject(), null,
                        List.of(new SimpleGrantedAuthority("ROLE_" + String.valueOf(perfil).toUpperCase())));
                SecurityContextHolder.getContext().setAuthentication(autenticacao);
            }
        }
        chain.doFilter(request, response);
    }

    public static String extrairToken(HttpServletRequest request) {
        String cabecalho = request.getHeader("Authorization");
        return cabecalho != null && cabecalho.startsWith("Bearer ") ? cabecalho.substring(7) : null;
    }
}
