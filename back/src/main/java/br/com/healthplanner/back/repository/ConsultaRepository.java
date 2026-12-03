package br.com.healthplanner.back.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import br.com.healthplanner.back.model.Consulta;

public interface ConsultaRepository extends JpaRepository<Consulta, Long> {

    // data e hora são texto ISO (AAAA-MM-DD / HH:MM): a ordem alfabética é a cronológica
    List<Consulta> findAllByOrderByDataAscHoraAsc();

    List<Consulta> findByMedicoIdOrderByDataAscHoraAsc(Long medicoId);

    List<Consulta> findByPacienteIdOrderByDataAscHoraAsc(Long pacienteId);

    List<Consulta> findByStatusIsNull();

    // Conflitos e bloqueios só consideram consultas que não foram canceladas
    List<Consulta> findByMedicoIdAndDataAndHoraAndStatusNot(Long medicoId, String data, String hora, String status);

    List<Consulta> findByPacienteIdAndDataAndHoraAndStatusNot(Long pacienteId, String data, String hora, String status);

    boolean existsByMedicoIdAndDataGreaterThanEqualAndStatusNot(Long medicoId, String data, String status);

    boolean existsByPacienteIdAndDataGreaterThanEqualAndStatusNot(Long pacienteId, String data, String status);

    // Pacientes que o médico atendeu ou vai atender (qualquer status: fica no histórico)
    @Query("select distinct c.pacienteId from Consulta c where c.medicoId = ?1")
    List<Long> pacientesDoMedico(Long medicoId);

    boolean existsByMedicoIdAndPacienteId(Long medicoId, Long pacienteId);
}
