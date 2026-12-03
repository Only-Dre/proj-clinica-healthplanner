package br.com.healthplanner.back.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.healthplanner.back.model.PedidoConsulta;

public interface PedidoConsultaRepository extends JpaRepository<PedidoConsulta, Long> {

    List<PedidoConsulta> findAllByOrderByCriadoEmDesc();

    List<PedidoConsulta> findByPacienteIdOrderByCriadoEmDesc(Long pacienteId);

    boolean existsByPacienteIdAndMedicoIdAndDataAndHoraAndStatus(Long pacienteId, Long medicoId, String data,
            String hora, String status);
}
