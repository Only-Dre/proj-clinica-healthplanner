package br.com.healthplanner.back.service;

import static br.com.healthplanner.back.exception.Validacao.dataValida;
import static br.com.healthplanner.back.exception.Validacao.horaValida;
import static br.com.healthplanner.back.exception.Validacao.invalido;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;

import br.com.healthplanner.back.model.Consulta;
import br.com.healthplanner.back.model.Medico;
import br.com.healthplanner.back.model.Paciente;
import br.com.healthplanner.back.repository.ConsultaRepository;
import br.com.healthplanner.back.repository.HorarioRepository;
import br.com.healthplanner.back.repository.MedicoRepository;
import br.com.healthplanner.back.repository.PacienteRepository;

// Regras de agenda usadas pelas consultas, pela remarcação do médico e pelos
// pedidos de consulta do paciente. As regras de agendamento em si ficam nos
// validadores (service/validacao), aplicados pelo AgendaDeConsultas.
@Service
public class AgendaService {

    // Igual a DIAS em front/src/utils/horarios.js (segunda = índice 0)
    public static final List<String> DIAS = List.of("Segunda-feira", "Terça-feira", "Quarta-feira",
            "Quinta-feira", "Sexta-feira", "Sábado", "Domingo");

    private final ConsultaRepository consultas;
    private final HorarioRepository horarios;
    private final MedicoRepository medicos;
    private final PacienteRepository pacientes;
    private final AgendaDeConsultas agendaDeConsultas;

    public AgendaService(ConsultaRepository consultas, HorarioRepository horarios, MedicoRepository medicos,
            PacienteRepository pacientes, AgendaDeConsultas agendaDeConsultas) {
        this.consultas = consultas;
        this.horarios = horarios;
        this.medicos = medicos;
        this.pacientes = pacientes;
        this.agendaDeConsultas = agendaDeConsultas;
    }

    public static String diaSemana(String data) {
        return DIAS.get(LocalDate.parse(data).getDayOfWeek().getValue() - 1);
    }

    // HH:MM com zero à esquerda: comparar texto é comparar horário
    public boolean dentroDoAtendimento(Long medicoId, String data, String hora) {
        return horarios.findByMedicoIdAndDiaSemana(medicoId, diaSemana(data)).stream()
                .anyMatch(h -> h.getHoraInicio().compareTo(hora) <= 0 && hora.compareTo(h.getHoraFim()) < 0);
    }

    // Horas já tomadas por consultas (não canceladas) do médico na data. Não expõe quem é o paciente.
    public List<String> horasOcupadas(Long medicoId, String data) {
        return consultas.findByMedicoIdOrderByDataAscHoraAsc(medicoId).stream()
                .filter(c -> data.equals(c.getData()) && !Consulta.CANCELADA.equals(c.getStatus()))
                .map(Consulta::getHora)
                .toList();
    }

    public static boolean noFuturo(String data, String hora) {
        return LocalDate.parse(data).atTime(LocalTime.parse(hora)).isAfter(LocalDateTime.now());
    }

    // Confere data, hora e prazo (futuro e até 1 ano), como o calendário do app.
    public static void validarDataHora(String data, String hora) {
        if (!dataValida(data) || !horaValida(hora)) {
            throw invalido("Informe data (AAAA-MM-DD) e hora (HH:MM) válidas.");
        }
        if (!noFuturo(data, hora)) {
            throw invalido("A consulta deve ser agendada para uma data e hora futuras.");
        }
        // mesmo limite do calendário do app (DIAS_AGENDAMENTO em front/src/utils/datas.js)
        if (LocalDate.parse(data).isAfter(LocalDate.now().plusYears(1))) {
            throw invalido("A consulta pode ser agendada com no máximo 1 ano de antecedência.");
        }
    }

    // Valida a consulta (nova ou editada) e preenche nomes e valor a partir dos cadastros.
    public void validarConsulta(Consulta consulta, Consulta atual) {
        if (consulta.getMedicoId() == null || consulta.getPacienteId() == null) {
            throw invalido("Selecione médico e paciente.");
        }
        Medico medico = medicos.findById(consulta.getMedicoId())
                .orElseThrow(() -> invalido("Médico não encontrado."));
        Paciente paciente = pacientes.findById(consulta.getPacienteId())
                .orElseThrow(() -> invalido("Paciente não encontrado."));

        if (!dataValida(consulta.getData()) || !horaValida(consulta.getHora())) {
            throw invalido("Informe data (AAAA-MM-DD) e hora (HH:MM) válidas.");
        }
        // até 7 dias antes
        if (consulta.getLembreteMinutos() != null
                && (consulta.getLembreteMinutos() < 0 || consulta.getLembreteMinutos() > 10080)) {
            throw invalido("Antecedência do lembrete inválida.");
        }

        // As regras de agendamento (funcionamento, antecedência, ativos, conflitos)
        // só rodam quando a agenda muda: o app regrava a consulta logo depois de
        // criar, só para guardar o ID do lembrete.
        boolean mudouAgenda = atual == null
                || !Objects.equals(atual.getData(), consulta.getData())
                || !Objects.equals(atual.getHora(), consulta.getHora())
                || !Objects.equals(atual.getMedicoId(), consulta.getMedicoId())
                || !Objects.equals(atual.getPacienteId(), consulta.getPacienteId());
        if (mudouAgenda) agendaDeConsultas.validar(consulta);

        // Os nomes vêm do cadastro, não do corpo da requisição
        consulta.setMedicoNome(medico.getNome());
        consulta.setPacienteNome(paciente.getNome());

        // Valor: o do médico ao marcar. Ao editar sem trocar de médico, mantém o combinado.
        boolean mantemValor = atual != null && atual.getMedicoId().equals(consulta.getMedicoId())
                && atual.getValor() != null;
        consulta.setValor(mantemValor ? atual.getValor() : medico.getValorConsulta());
    }

    // Depois que os horários de um médico mudam, marca as consultas futuras que
    // ficaram fora do atendimento (o médico precisa remarcá-las) e desmarca as
    // que voltaram a caber. Devolve quantas ficaram para remarcar.
    public int recalcularRemarcacoes(Long medicoId) {
        List<Consulta> futuras = consultas.findByMedicoIdOrderByDataAscHoraAsc(medicoId).stream()
                .filter(c -> !Consulta.CANCELADA.equals(c.getStatus()) && noFuturo(c.getData(), c.getHora()))
                .toList();
        int pendentes = 0;
        for (Consulta c : futuras) {
            boolean fora = !dentroDoAtendimento(medicoId, c.getData(), c.getHora());
            if (fora) pendentes++;
            if (fora != Boolean.TRUE.equals(c.getPrecisaRemarcar())) {
                c.setPrecisaRemarcar(fora);
                consultas.save(c);
            }
        }
        return pendentes;
    }
}
