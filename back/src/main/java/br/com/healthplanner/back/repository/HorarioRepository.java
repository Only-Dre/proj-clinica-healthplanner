package br.com.healthplanner.back.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import br.com.healthplanner.back.model.Horario;

public interface HorarioRepository extends JpaRepository<Horario, Long> {

    List<Horario> findAllByOrderByMedicoIdAscIdAsc();

    List<Horario> findByMedicoIdAndDiaSemana(Long medicoId, String diaSemana);

    @Transactional
    void deleteByMedicoId(Long medicoId);
}
