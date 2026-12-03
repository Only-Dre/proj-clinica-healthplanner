package br.com.healthplanner.back.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.healthplanner.back.model.Especialidade;

public interface EspecialidadeRepository extends JpaRepository<Especialidade, Long> {

    List<Especialidade> findAllByOrderByNomeAsc();

    Optional<Especialidade> findByNomeIgnoreCase(String nome);
}
