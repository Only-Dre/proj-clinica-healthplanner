package br.com.healthplanner.back.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.healthplanner.back.model.Medico;

public interface MedicoRepository extends JpaRepository<Medico, Long> {
}
