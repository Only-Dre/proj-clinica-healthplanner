package br.com.healthplanner.back;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

import br.com.healthplanner.back.model.Consulta;
import br.com.healthplanner.back.repository.ConsultaRepository;

// Agendamento, cancelamento e listagem de consultas (cartões do quadro).
// O banco é compartilhado com os outros testes: aqui cada teste usa médicos e
// pacientes criados por ele e datas a partir de 60 dias, longe das dos outros.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class ConsultasTest {

    @LocalServerPort
    private int port;

    @Autowired
    private ConsultaRepository consultas;

    private ApiCliente recepcao;

    @BeforeEach
    void entrar() throws Exception {
        recepcao = new ApiCliente(port).entrar("recepcao@clinica.com", "clinica123");
    }

    // Uma quarta-feira daqui a algumas semanas (dia útil, dentro do limite de 1 ano)
    private static String quarta(int semanas) {
        return LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.WEDNESDAY)).plusWeeks(semanas).toString();
    }

    private String novoMedico(String especialidade) throws Exception {
        HttpResponse<String> r = recepcao.enviar("POST", "/medicos",
                "{\"nome\":\"Dr. Teste " + System.nanoTime() + "\",\"especialidade\":\"" + especialidade + "\"}");
        assertThat(r.statusCode()).isEqualTo(201);
        return ApiCliente.campo(r.body(), "id");
    }

    private String novoPaciente() throws Exception {
        HttpResponse<String> r = recepcao.enviar("POST", "/pacientes",
                "{\"nome\":\"Paciente " + System.nanoTime() + "\",\"cpf\":\"000.000.000-00\"}");
        assertThat(r.statusCode()).isEqualTo(201);
        return ApiCliente.campo(r.body(), "id");
    }

    private HttpResponse<String> agendar(String medicoId, String pacienteId, String dataHora) throws Exception {
        String medico = medicoId == null ? "" : "\"idMedico\":" + medicoId + ",";
        return recepcao.enviar("POST", "/consultas",
                "{" + medico + "\"idPaciente\":" + pacienteId + ",\"data\":\"" + dataHora + "\"}");
    }

    @Test
    void agendaComCreatedLocationEDadosDaConsulta() throws Exception {
        String medico = novoMedico("Cardiologia");
        String paciente = novoPaciente();

        HttpResponse<String> r = agendar(medico, paciente, quarta(9) + "T10:00");

        assertThat(r.statusCode()).isEqualTo(201);
        String id = ApiCliente.campo(r.body(), "id");
        assertThat(r.headers().firstValue("Location")).hasValueSatisfying(
                location -> assertThat(location).endsWith("/consultas/" + id));
        assertThat(ApiCliente.campo(r.body(), "medicoId")).isEqualTo(medico);
        assertThat(ApiCliente.campo(r.body(), "pacienteId")).isEqualTo(paciente);
        assertThat(ApiCliente.campo(r.body(), "dataHora")).isEqualTo(quarta(9) + "T10:00:00");
        assertThat(ApiCliente.campo(r.body(), "cancelada")).isEqualTo("false");
        assertThat(recepcao.get("/consultas/" + id).statusCode()).isEqualTo(200);
    }

    @Test
    void aceitaDataEHoraSeparadasComoOApp() throws Exception {
        HttpResponse<String> r = recepcao.enviar("POST", "/consultas", "{\"medicoId\":" + novoMedico("Pediatria")
                + ",\"pacienteId\":" + novoPaciente() + ",\"data\":\"" + quarta(9) + "\",\"hora\":\"11:00\"}");

        assertThat(r.statusCode()).isEqualTo(201);
        assertThat(ApiCliente.campo(r.body(), "hora")).isEqualTo("11:00");
    }

    @Test
    void respeitaOHorarioDeFuncionamentoDaClinica() throws Exception {
        String medico = novoMedico("Cardiologia");
        String domingo = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.SUNDAY)).plusWeeks(10).toString();

        for (String foraDoHorario : new String[] { domingo + "T10:00", quarta(10) + "T06:00",
                quarta(10) + "T18:30", quarta(10) + "T19:00" }) {
            HttpResponse<String> r = agendar(medico, novoPaciente(), foraDoHorario);
            assertThat(r.statusCode()).as(foraDoHorario).isEqualTo(400);
            assertThat(ApiCliente.campo(r.body(), "mensagem")).contains("horário de funcionamento");
        }

        // A última consulta do dia começa às 18:00 e termina às 19:00
        assertThat(agendar(medico, novoPaciente(), quarta(10) + "T18:00").statusCode()).isEqualTo(201);
        assertThat(agendar(medico, novoPaciente(), quarta(10) + "T07:00").statusCode()).isEqualTo(201);
    }

    @Test
    void naoAgendaNoPassado() throws Exception {
        HttpResponse<String> r = agendar(novoMedico("Cardiologia"), novoPaciente(), "2020-01-08T10:00");

        assertThat(r.statusCode()).isEqualTo(400);
        assertThat(ApiCliente.campo(r.body(), "mensagem")).contains("30 minutos");
    }

    @Test
    void pacienteEMedicoInativosNaoTemConsulta() throws Exception {
        String medico = novoMedico("Cardiologia");
        String pacienteInativo = novoPaciente();
        assertThat(recepcao.enviar("DELETE", "/pacientes/" + pacienteInativo, null).statusCode()).isEqualTo(204);

        HttpResponse<String> r = agendar(medico, pacienteInativo, quarta(11) + "T10:00");
        assertThat(r.statusCode()).isEqualTo(400);
        assertThat(ApiCliente.campo(r.body(), "mensagem")).contains("paciente inativo");

        String medicoInativo = novoMedico("Cardiologia");
        assertThat(recepcao.enviar("DELETE", "/medicos/" + medicoInativo, null).statusCode()).isEqualTo(204);
        r = agendar(medicoInativo, novoPaciente(), quarta(11) + "T10:00");
        assertThat(r.statusCode()).isEqualTo(400);
        assertThat(ApiCliente.campo(r.body(), "mensagem")).contains("médico inativo");

        // Inativo sai da lista, mas o cadastro continua para o histórico
        assertThat(recepcao.get("/medicos").body()).doesNotContain("\"id\":" + medicoInativo + ",");
        assertThat(recepcao.get("/medicos/" + medicoInativo).body()).contains("\"ativo\":false");
    }

    @Test
    void pacienteSoTemUmaConsultaPorDia() throws Exception {
        String paciente = novoPaciente();
        assertThat(agendar(novoMedico("Cardiologia"), paciente, quarta(12) + "T08:00").statusCode()).isEqualTo(201);

        HttpResponse<String> r = agendar(novoMedico("Pediatria"), paciente, quarta(12) + "T15:00");

        assertThat(r.statusCode()).isEqualTo(400);
        assertThat(ApiCliente.campo(r.body(), "mensagem")).contains("já tem uma consulta agendada nesse dia");
        // Em outro dia pode
        assertThat(agendar(novoMedico("Pediatria"), paciente, quarta(13) + "T15:00").statusCode()).isEqualTo(201);
    }

    @Test
    void medicoNaoTemDuasConsultasNoMesmoHorario() throws Exception {
        String medico = novoMedico("Cardiologia");
        assertThat(agendar(medico, novoPaciente(), quarta(14) + "T09:00").statusCode()).isEqualTo(201);

        HttpResponse<String> mesmoHorario = agendar(medico, novoPaciente(), quarta(14) + "T09:00");
        assertThat(mesmoHorario.statusCode()).isEqualTo(400);
        assertThat(ApiCliente.campo(mesmoHorario.body(), "mensagem")).contains("médico já tem outra consulta");
        // A consulta dura 1 h: 09:30 ainda está ocupado, 10:00 já está livre
        assertThat(agendar(medico, novoPaciente(), quarta(14) + "T09:30").statusCode()).isEqualTo(400);
        assertThat(agendar(medico, novoPaciente(), quarta(14) + "T10:00").statusCode()).isEqualTo(201);
    }

    @Test
    void semMedicoOSistemaSorteiaUmMedicoLivre() throws Exception {
        String especialidade = "Especialidade " + System.nanoTime();
        String unico = novoMedico(especialidade);

        HttpResponse<String> r = recepcao.enviar("POST", "/consultas", "{\"idPaciente\":" + novoPaciente()
                + ",\"especialidade\":\"" + especialidade + "\",\"data\":\"" + quarta(15) + "T10:00\"}");
        assertThat(r.statusCode()).isEqualTo(201);
        assertThat(ApiCliente.campo(r.body(), "medicoId")).isEqualTo(unico);

        // O único médico da especialidade já está ocupado nesse horário
        r = recepcao.enviar("POST", "/consultas", "{\"idPaciente\":" + novoPaciente()
                + ",\"especialidade\":\"" + especialidade + "\",\"data\":\"" + quarta(15) + "T10:00\"}");
        assertThat(r.statusCode()).isEqualTo(400);
        assertThat(ApiCliente.campo(r.body(), "mensagem")).contains("disponível");

        // Sem especialidade, qualquer médico ativo e livre
        r = agendar(null, novoPaciente(), quarta(15) + "T10:00");
        assertThat(r.statusCode()).isEqualTo(201);
        assertThat(ApiCliente.campo(r.body(), "medicoId")).isNotNull().isNotEqualTo(unico);
    }

    @Test
    void validaOsCamposDoAgendamento() throws Exception {
        HttpResponse<String> r = recepcao.enviar("POST", "/consultas", "{\"idMedico\":1,\"data\":\"amanhã\"}");

        assertThat(r.statusCode()).isEqualTo(400);
        assertThat(r.body()).startsWith("[")
                .contains("\"campo\":\"idPaciente\"")
                .contains("\"campo\":\"data\"")
                .doesNotContain("Exception").doesNotContain("at br.com");
    }

    @Test
    void cancelaComMotivoEAntecedenciaDe24Horas() throws Exception {
        String id = ApiCliente.campo(agendar(novoMedico("Cardiologia"), novoPaciente(), quarta(16) + "T10:00").body(),
                "id");

        HttpResponse<String> semMotivo = recepcao.enviar("DELETE", "/consultas/" + id, null);
        assertThat(semMotivo.statusCode()).isEqualTo(400);
        assertThat(ApiCliente.campo(semMotivo.body(), "mensagem")).contains("motivo");

        HttpResponse<String> motivoInvalido = recepcao.cancelar(id, "CHUVA");
        assertThat(motivoInvalido.statusCode()).isEqualTo(400);
        assertThat(motivoInvalido.body()).contains("\"campo\":\"motivo\"");

        assertThat(recepcao.cancelar(id, "paciente desistiu").statusCode()).isEqualTo(204);
        String cancelada = recepcao.get("/consultas/" + id).body();
        assertThat(cancelada).contains("\"status\":\"cancelada\"").contains("\"motivoCancelamento\":\"PACIENTE_DESISTIU\"");

        HttpResponse<String> deNovo = recepcao.cancelar(id, "OUTROS");
        assertThat(deNovo.statusCode()).isEqualTo(400);
        assertThat(ApiCliente.campo(deNovo.body(), "mensagem")).contains("já foi cancelada");

        assertThat(recepcao.cancelar(999999, "OUTROS").statusCode()).isEqualTo(404);
    }

    @Test
    void naoCancelaComMenosDe24Horas() throws Exception {
        // Gravada direto no banco: pela API não dá para marcar tão perto em qualquer horário do dia
        LocalDateTime daquiADuasHoras = LocalDateTime.now().plusHours(2);
        Consulta consulta = new Consulta();
        consulta.setMedicoId(Long.valueOf(novoMedico("Cardiologia")));
        consulta.setPacienteId(Long.valueOf(novoPaciente()));
        consulta.setData(daquiADuasHoras.toLocalDate().toString());
        consulta.setHora(daquiADuasHoras.toLocalTime().withSecond(0).withNano(0).toString());
        consulta.setStatus(Consulta.AGENDADA);
        Long id = consultas.save(consulta).getId();

        HttpResponse<String> r = recepcao.cancelar(id, "MEDICO_CANCELOU");

        assertThat(r.statusCode()).isEqualTo(400);
        assertThat(ApiCliente.campo(r.body(), "mensagem")).contains("24 horas");
    }

    @Test
    void listaPaginadaEmOrdemDeDataHoraComCanceladasIdentificadas() throws Exception {
        String medico = novoMedico("Cardiologia");
        String depois = ApiCliente.campo(agendar(medico, novoPaciente(), quarta(17) + "T15:00").body(), "id");
        String antes = ApiCliente.campo(agendar(medico, novoPaciente(), quarta(17) + "T08:00").body(), "id");
        recepcao.cancelar(depois, "OUTROS");

        String pagina = recepcao.get("/consultas?size=1000").body();
        assertThat(pagina).contains("\"content\":[").contains("\"totalElements\":");
        assertThat(pagina.indexOf("\"id\":" + antes + ",")).isLessThan(pagina.indexOf("\"id\":" + depois + ","));
        assertThat(pagina).contains("\"id\":" + depois + ",\"pacienteId\"");
        assertThat(pagina).contains("\"cancelada\":true");

        String primeira = recepcao.get("/consultas?size=1").body();
        assertThat(primeira).contains("\"size\":1").contains("\"number\":0");
    }

    @Test
    void rotasDeConsultasExigemToken() throws Exception {
        ApiCliente anonimo = new ApiCliente(port);

        assertThat(anonimo.get("/consultas").statusCode()).isEqualTo(401);
        assertThat(anonimo.get("/consultas/1").statusCode()).isEqualTo(401);
        assertThat(anonimo.enviar("POST", "/consultas", "{}").statusCode()).isEqualTo(401);
        assertThat(anonimo.cancelar(1, "OUTROS").statusCode()).isEqualTo(401);
    }
}
