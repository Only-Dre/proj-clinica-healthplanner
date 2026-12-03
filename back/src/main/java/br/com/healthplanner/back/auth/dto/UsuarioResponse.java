package br.com.healthplanner.back.auth.dto;

// medicoId/pacienteId: cadastro ligado ao login (null para a recepção)
public record UsuarioResponse(Long id, String nome, String email, String perfil, Long medicoId, Long pacienteId) {
}
