package br.com.healthplanner.back.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

import br.com.healthplanner.back.model.Medico;

public interface MedicoRepository extends JpaRepository<Medico, Long> {

    // Exclusão lógica: as listas mostram só os ativos
    List<Medico> findByAtivoTrue(Sort ordem);

    List<Medico> findByAtivoTrueAndEspecialidadeIgnoreCase(String especialidade);

    Optional<Medico> findFirstByEmailIgnoreCase(String email);
}
