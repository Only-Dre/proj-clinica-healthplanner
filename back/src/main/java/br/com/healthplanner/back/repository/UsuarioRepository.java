package br.com.healthplanner.back.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.healthplanner.back.model.Usuario;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByEmailIgnoreCase(String email);
}
