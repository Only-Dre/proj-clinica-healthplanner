package br.com.healthplanner.back.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.healthplanner.back.model.Paciente;

public interface PacienteRepository extends JpaRepository<Paciente, Long> {

    Optional<Paciente> findFirstByEmailIgnoreCase(String email);
}
