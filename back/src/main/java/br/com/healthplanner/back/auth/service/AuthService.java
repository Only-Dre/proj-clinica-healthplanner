package br.com.healthplanner.back.auth.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import br.com.healthplanner.back.auth.config.Acesso;
import br.com.healthplanner.back.auth.config.JwtUtil;
import br.com.healthplanner.back.auth.config.TokensRevogados;
import br.com.healthplanner.back.auth.dto.LoginResponse;
import br.com.healthplanner.back.auth.dto.UsuarioResponse;
import br.com.healthplanner.back.model.Usuario;
import br.com.healthplanner.back.repository.MedicoRepository;
import br.com.healthplanner.back.repository.PacienteRepository;
import br.com.healthplanner.back.repository.UsuarioRepository;
import io.jsonwebtoken.Claims;

@Service
public class AuthService {

    private final UsuarioRepository usuarios;
    private final MedicoRepository medicos;
    private final PacienteRepository pacientes;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final TokensRevogados tokensRevogados;

    public AuthService(UsuarioRepository usuarios, MedicoRepository medicos, PacienteRepository pacientes,
            PasswordEncoder passwordEncoder, JwtUtil jwtUtil, TokensRevogados tokensRevogados) {
        this.usuarios = usuarios;
        this.medicos = medicos;
        this.pacientes = pacientes;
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

        vincularCadastro(usuario);
        return new LoginResponse(jwtUtil.generateToken(usuario), paraResposta(usuario));
    }

    // Liga o login de médico/paciente ao cadastro com o mesmo e-mail, se ainda
    // não estiver ligado (ex.: o cadastro foi criado depois do usuário). Sem
    // isso o médico entra mas não vê a própria agenda nem define o preço.
    private void vincularCadastro(Usuario usuario) {
        boolean mudou = false;
        if (usuario.temPerfil(Acesso.MEDICO) && usuario.getMedicoId() == null) {
            var medico = medicos.findFirstByEmailIgnoreCase(usuario.getEmail());
            if (medico.isPresent()) {
                usuario.setMedicoId(medico.get().getId());
                mudou = true;
            }
        }
        if (usuario.temPerfil(Acesso.PACIENTE) && usuario.getPacienteId() == null) {
            var paciente = pacientes.findFirstByEmailIgnoreCase(usuario.getEmail());
            if (paciente.isPresent()) {
                usuario.setPacienteId(paciente.get().getId());
                mudou = true;
            }
        }
        if (mudou) usuarios.save(usuario);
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
