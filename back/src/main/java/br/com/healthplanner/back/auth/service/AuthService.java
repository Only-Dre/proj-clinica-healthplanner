package br.com.healthplanner.back.auth.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import br.com.healthplanner.back.auth.config.JwtUtil;
import br.com.healthplanner.back.auth.config.TokensRevogados;
import br.com.healthplanner.back.auth.dto.LoginResponse;
import br.com.healthplanner.back.auth.dto.UsuarioResponse;
import br.com.healthplanner.back.model.Usuario;
import br.com.healthplanner.back.repository.UsuarioRepository;
import io.jsonwebtoken.Claims;

@Service
public class AuthService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final TokensRevogados tokensRevogados;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder passwordEncoder, JwtUtil jwtUtil,
            TokensRevogados tokensRevogados) {
        this.usuarios = usuarios;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.tokensRevogados = tokensRevogados;
    }

    public LoginResponse autenticar(String email, String senha) {
        if (email == null || senha == null || email.isBlank() || senha.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe e-mail e senha.");
        }

        Usuario usuario = usuarios.findByEmailIgnoreCase(email.trim())
                .filter(u -> passwordEncoder.matches(senha, u.getSenha()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha inválidos."));

        return new LoginResponse(jwtUtil.generateToken(usuario), paraResposta(usuario));
    }

    // Revoga o token, se for válido. Token inválido ou ausente não é erro: a sessão já acabou.
    public void encerrar(String token) {
        if (token == null) return;
        Claims claims = jwtUtil.validar(token);
        if (claims != null && claims.getId() != null) {
            tokensRevogados.revogar(claims.getId(), claims.getExpiration().toInstant());
        }
    }

    public UsuarioResponse perfil(String email) {
        return usuarios.findByEmailIgnoreCase(email)
                .map(this::paraResposta)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário não encontrado."));
    }

    private UsuarioResponse paraResposta(Usuario usuario) {
        return new UsuarioResponse(usuario.getId(), usuario.getNome(), usuario.getEmail(), usuario.getPerfil(),
                usuario.getMedicoId(), usuario.getPacienteId());
    }
}
