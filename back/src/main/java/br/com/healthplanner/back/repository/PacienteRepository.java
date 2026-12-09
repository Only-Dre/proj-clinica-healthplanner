package br.com.healthplanner.back.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

import br.com.healthplanner.back.model.Paciente;

public interface PacienteRepository extends JpaRepository<Paciente, Long> {

    // Exclusão lógica: as listas mostram só os ativos
    List<Paciente> findByAtivoTrue(Sort ordem);

    Optional<Paciente> findFirstByEmailIgnoreCase(String email);
}
