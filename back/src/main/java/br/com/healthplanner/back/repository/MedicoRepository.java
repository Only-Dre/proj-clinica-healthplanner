package br.com.healthplanner.back.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.healthplanner.back.model.Medico;

public interface MedicoRepository extends JpaRepository<Medico, Long> {

    Optional<Medico> findFirstByEmailIgnoreCase(String email);
}
