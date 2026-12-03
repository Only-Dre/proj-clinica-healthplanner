package br.com.healthplanner.back;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

// Dados iniciais: médico 1 (login joao@clinica.com) atende segunda 08:00–12:00
// (horário 1) e quarta 14:00–18:00; médico 2 atende terça 09:00–13:00 (horário 3).
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class RemarcacaoPedidosTest {

    @LocalServerPort
    private int port;

    private ApiCliente recepcao;
    private ApiCliente medico;
    private ApiCliente paciente;

    @BeforeEach
    void entrar() throws Exception {
        recepcao = new ApiCliente(port).entrar("recepcao@clinica.com", "clinica123");
        medico = new ApiCliente(port).entrar("joao@clinica.com", "medico123");
        paciente = new ApiCliente(port).entrar("lucas@exemplo.com", "paciente123");
    }

    private static String proxima(DayOfWeek dia, int semanasAFrente) {
        return LocalDate.now().with(TemporalAdjusters.next(dia)).plusWeeks(semanasAFrente).toString();
    }

    private static String json(String data, String hora) {
        return "{\"data\":\"" + data + "\",\"hora\":\"" + hora + "\"}";
    }

    @Test
    void medicoMudaHorarioEPrecisaRemarcarAsConsultasQueFicaramFora() throws Exception {
        String segunda = proxima(DayOfWeek.MONDAY, 3);
        HttpResponse<String> criada = recepcao.enviar("POST", "/consultas",
                "{\"medicoId\":1,\"pacienteId\":4,\"data\":\"" + segunda + "\",\"hora\":\"09:00\"}");
        String id = ApiCliente.campo(criada.body(), "id");
        assertThat(ApiCliente.campo(criada.body(), "precisaRemarcar")).isEqualTo("false");

        // O médico não mexe no horário de outro médico
        assertThat(medico.enviar("PUT", "/horarios/3",
                "{\"medicoId\":2,\"diaSemana\":\"Terça-feira\",\"horaInicio\":\"10:00\",\"horaFim\":\"13:00\"}")
                .statusCode()).isEqualTo(403);

        // Muda a própria segunda para 10:00–12:00: a consulta das 09:00 fica fora
        assertThat(medico.enviar("PUT", "/horarios/1",
                "{\"medicoId\":1,\"diaSemana\":\"Segunda-feira\",\"horaInicio\":\"10:00\",\"horaFim\":\"12:00\"}")
                .statusCode()).isEqualTo(200);
        assertThat(ApiCliente.campo(medico.get("/consultas/" + id).body(), "precisaRemarcar")).isEqualTo("true");

        // Remarcar fora do novo atendimento não vale; dentro, resolve a pendência
        assertThat(medico.enviar("PUT", "/consultas/" + id + "/remarcar", json(segunda, "08:00")).statusCode())
                .isEqualTo(400);
        HttpResponse<String> remarcada = medico.enviar("PUT", "/consultas/" + id + "/remarcar",
                json(segunda, "10:30"));
        assertThat(remarcada.statusCode()).isEqualTo(200);
        assertThat(ApiCliente.campo(remarcada.body(), "hora")).isEqualTo("10:30");
        assertThat(ApiCliente.campo(remarcada.body(), "precisaRemarcar")).isEqualTo("false");

        // Sem pendência, o médico não remarca por conta própria
        assertThat(medico.enviar("PUT", "/consultas/" + id + "/remarcar", json(segunda, "11:00")).statusCode())
                .isEqualTo(400);
        // Paciente não remarca
        assertThat(paciente.enviar("PUT", "/consultas/" + id + "/remarcar", json(segunda, "11:00")).statusCode())
                .isEqualTo(403);

        // Volta o horário original para não afetar os outros testes
        medico.enviar("PUT", "/horarios/1",
                "{\"medicoId\":1,\"diaSemana\":\"Segunda-feira\",\"horaInicio\":\"08:00\",\"horaFim\":\"12:00\"}");
    }

    @Test
    void pacientePedeERecepcaoAceitaOuRecusa() throws Exception {
        String terca = proxima(DayOfWeek.TUESDAY, 5);
        String pedido = "{\"medicoId\":2,\"data\":\"" + terca + "\",\"hora\":\"10:00\",\"observacao\":\"Retorno\"}";

        HttpResponse<String> criado = paciente.enviar("POST", "/pedidos", pedido);
        assertThat(criado.statusCode()).isEqualTo(201);
        assertThat(ApiCliente.campo(criado.body(), "status")).isEqualTo("pendente");
        assertThat(ApiCliente.campo(criado.body(), "pacienteId")).isEqualTo("1");
        String id = ApiCliente.campo(criado.body(), "id");

        assertThat(paciente.enviar("POST", "/pedidos", pedido).statusCode()).isEqualTo(409);
        assertThat(paciente.enviar("POST", "/pedidos",
                "{\"medicoId\":2,\"data\":\"" + terca + "\",\"hora\":\"15:00\"}").statusCode()).isEqualTo(400);
        assertThat(medico.enviar("POST", "/pedidos", pedido).statusCode()).isEqualTo(403);
        assertThat(paciente.enviar("POST", "/pedidos/" + id + "/aceitar", null).statusCode()).isEqualTo(403);
        assertThat(paciente.get("/pedidos").body()).contains("Retorno");

        HttpResponse<String> aceito = recepcao.enviar("POST", "/pedidos/" + id + "/aceitar", null);
        assertThat(aceito.statusCode()).isEqualTo(200);
        assertThat(ApiCliente.campo(aceito.body(), "status")).isEqualTo("aceito");
        assertThat(paciente.get("/consultas").body()).contains("\"data\":\"" + terca + "\"");
        assertThat(paciente.get("/medicos/2/horarios-ocupados?data=" + terca).body()).contains("10:00");
        assertThat(recepcao.enviar("POST", "/pedidos/" + id + "/aceitar", null).statusCode()).isEqualTo(400);

        // Horário já ocupado não pode ser pedido
        assertThat(paciente.enviar("POST", "/pedidos", pedido).statusCode()).isEqualTo(409);

        // Recusa exige motivo, e o paciente vê o motivo
        String outro = ApiCliente.campo(paciente.enviar("POST", "/pedidos",
                "{\"medicoId\":2,\"data\":\"" + terca + "\",\"hora\":\"11:00\"}").body(), "id");
        assertThat(recepcao.enviar("POST", "/pedidos/" + outro + "/recusar", "{}").statusCode()).isEqualTo(400);
        assertThat(recepcao.enviar("POST", "/pedidos/" + outro + "/recusar",
                "{\"motivoRecusa\":\"Médico em congresso\"}").statusCode()).isEqualTo(200);
        assertThat(paciente.get("/pedidos").body()).contains("Médico em congresso");

        // O paciente desiste de um pedido pendente; depois disso a recepção não aceita mais
        String desistido = ApiCliente.campo(paciente.enviar("POST", "/pedidos",
                "{\"medicoId\":2,\"data\":\"" + terca + "\",\"hora\":\"12:00\"}").body(), "id");
        assertThat(paciente.enviar("DELETE", "/pedidos/" + desistido, null).statusCode()).isEqualTo(204);
        assertThat(recepcao.enviar("POST", "/pedidos/" + desistido + "/aceitar", null).statusCode()).isEqualTo(400);
    }
}
