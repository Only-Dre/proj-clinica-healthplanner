package br.com.healthplanner.back.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.healthplanner.back.model.Consulta;

public interface ConsultaRepository extends JpaRepository<Consulta, Long> {

    // data e hora são texto ISO (AAAA-MM-DD / HH:MM): a ordem alfabética é a cronológica
    List<Consulta> findAllByOrderByDataAscHoraAsc();

    List<Consulta> findByMedicoIdAndDataAndHora(Long medicoId, String data, String hora);

    List<Consulta> findByPacienteIdAndDataAndHora(Long pacienteId, String data, String hora);

    boolean existsByMedicoIdAndDataGreaterThanEqual(Long medicoId, String data);

    boolean existsByPacienteIdAndDataGreaterThanEqual(Long pacienteId, String data);
}
