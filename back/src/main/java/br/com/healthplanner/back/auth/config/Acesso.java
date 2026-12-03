package br.com.healthplanner.back.auth.config;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import br.com.healthplanner.back.model.Usuario;
import br.com.healthplanner.back.repository.UsuarioRepository;

// Quem está fazendo a requisição. O SecurityConfig decide quais rotas cada
// perfil alcança; os controllers usam isto para filtrar os dados (o médico só
// vê os próprios pacientes e consultas, o paciente só as dele).
@Component
public class Acesso {

    public static final String RECEPCAO = "recepcao";
    public static final String MEDICO = "medico";
    public static final String PACIENTE = "paciente";

    private final UsuarioRepository usuarios;

    public Acesso(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    public Usuario atual() {
        Authentication autenticacao = SecurityContextHolder.getContext().getAuthentication();
        if (autenticacao == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token ausente ou inválido.");
        }
        return usuarios.findByEmailIgnoreCase(autenticacao.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário não encontrado."));
    }

    public static ResponseStatusException proibido() {
        return new ResponseStatusException(HttpStatus.FORBIDDEN, "Seu perfil não tem permissão para esta ação.");
    }
}
