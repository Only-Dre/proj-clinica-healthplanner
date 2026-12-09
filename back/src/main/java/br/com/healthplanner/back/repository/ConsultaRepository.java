package br.com.healthplanner.back.repository;

import java.util.List;
import java.util.Objects;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import br.com.healthplanner.back.model.Consulta;

public interface ConsultaRepository extends JpaRepository<Consulta, Long> {

    // data e hora são texto ISO (AAAA-MM-DD / HH:MM): a ordem alfabética é a cronológica
    List<Consulta> findByMedicoIdOrderByDataAscHoraAsc(Long medicoId);

    // Listagem paginada (GET /consultas), por perfil
    Page<Consulta> findByMedicoId(Long medicoId, Pageable paginacao);

    Page<Consulta> findByPacienteId(Long pacienteId, Pageable paginacao);

    Page<Consulta> findByMedicoIdAndPacienteId(Long medicoId, Long pacienteId, Pageable paginacao);

    List<Consulta> findByStatusIsNull();

    // Conflitos e bloqueios só consideram consultas que não foram canceladas
    List<Consulta> findByMedicoIdAndDataAndStatusNot(Long medicoId, String data, String status);

    List<Consulta> findByPacienteIdAndDataAndStatusNot(Long pacienteId, String data, String status);

    // Outra consulta não cancelada do médico que se sobrepõe a esta (duração de 1 h).
    // A própria consulta (edição/remarcação) não conta como conflito.
    default boolean medicoOcupado(Long medicoId, Consulta consulta) {
        return findByMedicoIdAndDataAndStatusNot(medicoId, consulta.getData(), Consulta.CANCELADA).stream()
                .anyMatch(outra -> !Objects.equals(outra.getId(), consulta.getId())
                        && outra.sobrepoe(consulta.getDataHora()));
    }

    boolean existsByMedicoIdAndDataGreaterThanEqualAndStatusNot(Long medicoId, String data, String status);

    boolean existsByPacienteIdAndDataGreaterThanEqualAndStatusNot(Long pacienteId, String data, String status);

    // Pacientes que o médico atendeu ou vai atender (qualquer status: fica no histórico)
    @Query("select distinct c.pacienteId from Consulta c where c.medicoId = ?1")
    List<Long> pacientesDoMedico(Long medicoId);

    boolean existsByMedicoIdAndPacienteId(Long medicoId, Long pacienteId);
}
