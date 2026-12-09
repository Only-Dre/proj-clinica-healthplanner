package br.com.healthplanner.back;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.time.LocalDate;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class CrudControllerTest {

    @LocalServerPort
    private int port;

    private ApiCliente api;

    @BeforeEach
    void entrar() throws Exception {
        api = new ApiCliente(port).entrar("recepcao@clinica.com", "clinica123");
    }

    @Test
    void deveGerenciarMedico() throws Exception {
        HttpResponse<String> criado = api.enviar("POST", "/medicos",
                "{\"nome\":\"Dra. Ana\",\"especialidade\":\"Cardiologia\",\"crm\":\"99999/MG\",\"email\":\"ana@clinica.com\",\"telefone\":\"(31)99999-0000\",\"endereco\":\"Rua A, 10\",\"fotoUri\":\"file:///foto.jpg\"}");
        assertThat(criado.statusCode()).isEqualTo(201);
        String id = ApiCliente.campo(criado.body(), "id");

        HttpResponse<String> editado = api.enviar("PUT", "/medicos/" + id,
                "{\"id\":" + id + ",\"nome\":\"Dra. Ana Lima\",\"especialidade\":\"Pediatria\"}");
        assertThat(editado.statusCode()).isEqualTo(200);
        assertThat(editado.body()).contains("Dra. Ana Lima");

        assertThat(api.get("/medicos").body()).contains("Dra. Ana Lima");
        assertThat(api.enviar("DELETE", "/medicos/" + id, null).statusCode()).isEqualTo(204);
        assertThat(api.enviar("DELETE", "/medicos/" + id, null).statusCode()).isEqualTo(404);
    }

    @Test
    void deveValidarCamposObrigatoriosDoPaciente() throws Exception {
        HttpResponse<String> resposta = api.enviar("POST", "/pacientes", "{\"nome\":\"Sem CPF\"}");

        assertThat(resposta.statusCode()).isEqualTo(400);
        assertThat(ApiCliente.campo(resposta.body(), "erro")).isEqualTo("Nome e CPF são obrigatórios.");
    }

    @Test
    void deveGerenciarPaciente() throws Exception {
        HttpResponse<String> criado = api.enviar("POST", "/pacientes",
                "{\"nome\":\"Maria\",\"cpf\":\"123.456.789-00\",\"dataNascimento\":\"1995-07-15\",\"telefone\":\"(31)98888-1111\",\"email\":\"maria@email.com\"}");
        assertThat(criado.statusCode()).isEqualTo(201);
        assertThat(api.get("/pacientes").body()).contains("Maria");
    }

    @Test
    void naoDeveAgendarDuasConsultasNoMesmoHorarioDoMedico() throws Exception {
        String data = ApiCliente.diaUtil(10);
        String consulta = "{\"medicoId\":2,\"pacienteId\":1,\"data\":\"" + data + "\",\"hora\":\"10:00\"}";

        HttpResponse<String> primeira = api.enviar("POST", "/consultas", consulta);
        assertThat(primeira.statusCode()).isEqualTo(201);
        assertThat(ApiCliente.campo(primeira.body(), "medicoNome")).isEqualTo("Antônio de Oliveira");
        String id = ApiCliente.campo(primeira.body(), "id");

        HttpResponse<String> segunda = api.enviar("POST", "/consultas",
                "{\"medicoId\":2,\"pacienteId\":2,\"data\":\"" + data + "\",\"hora\":\"10:00\"}");
        assertThat(segunda.statusCode()).isEqualTo(400);
        assertThat(ApiCliente.campo(segunda.body(), "mensagem")).contains("médico já tem outra consulta");

        // o app regrava a consulta para guardar o ID do lembrete
        HttpResponse<String> comLembrete = api.enviar("PUT", "/consultas/" + id,
                "{\"id\":" + id + ",\"medicoId\":2,\"pacienteId\":1,\"data\":\"" + data
                        + "\",\"hora\":\"10:00\",\"notificationId\":\"abc-123\",\"lembreteMinutos\":15}");
        assertThat(comLembrete.statusCode()).isEqualTo(200);
        assertThat(comLembrete.body()).contains("abc-123");
        assertThat(ApiCliente.campo(comLembrete.body(), "lembreteMinutos")).isEqualTo("15");

        // médico com consulta futura não pode ser excluído
        assertThat(api.enviar("DELETE", "/medicos/2", null).statusCode()).isEqualTo(409);
        assertThat(api.cancelar(id, "PACIENTE_DESISTIU").statusCode()).isEqualTo(204);
    }

    @Test
    void naoDeveAgendarConsultaNoPassado() throws Exception {
        HttpResponse<String> resposta = api.enviar("POST", "/consultas",
                "{\"medicoId\":1,\"pacienteId\":1,\"data\":\"2020-01-01\",\"hora\":\"10:00\"}");

        assertThat(resposta.statusCode()).isEqualTo(400);
    }

    @Test
    void deveAceitarConsultaAteUmAnoEDepoisNao() throws Exception {
        LocalDate limite = LocalDate.now().plusYears(1);
        // a clínica não abre aos domingos: recua um dia para continuar dentro do limite
        String umAno = (limite.getDayOfWeek() == java.time.DayOfWeek.SUNDAY ? limite.minusDays(1) : limite).toString();
        HttpResponse<String> noLimite = api.enviar("POST", "/consultas",
                "{\"medicoId\":3,\"pacienteId\":3,\"data\":\"" + umAno + "\",\"hora\":\"14:00\"}");
        assertThat(noLimite.statusCode()).isEqualTo(201);
        api.cancelar(ApiCliente.campo(noLimite.body(), "id"), "OUTROS");

        LocalDate passouDoLimite = LocalDate.now().plusYears(1).plusDays(1);
        String depois = (passouDoLimite.getDayOfWeek() == java.time.DayOfWeek.SUNDAY
                ? passouDoLimite.plusDays(1) : passouDoLimite).toString();
        HttpResponse<String> passou = api.enviar("POST", "/consultas",
                "{\"medicoId\":3,\"pacienteId\":3,\"data\":\"" + depois + "\",\"hora\":\"14:00\"}");
        assertThat(passou.statusCode()).isEqualTo(400);
        assertThat(ApiCliente.campo(passou.body(), "mensagem")).contains("1 ano");
    }

    @Test
    void deveRecusarHorarioEmConflito() throws Exception {
        // médico 1 já atende Segunda-feira 08:00–12:00 (dados iniciais)
        HttpResponse<String> resposta = api.enviar("POST", "/horarios",
                "{\"medicoId\":1,\"diaSemana\":\"Segunda-feira\",\"horaInicio\":\"11:00\",\"horaFim\":\"13:00\"}");

        assertThat(resposta.statusCode()).isEqualTo(409);
        assertThat(ApiCliente.campo(resposta.body(), "erro")).startsWith("Conflita com Segunda-feira");
    }

    @Test
    void deveListarEspecialidadesEmOrdemENaoDuplicar() throws Exception {
        String lista = api.get("/especialidades").body();
        assertThat(lista.indexOf("Cardiologia")).isLessThan(lista.indexOf("Pediatria"));

        HttpResponse<String> duplicada = api.enviar("POST", "/especialidades", "{\"nome\":\"cardiologia\"}");
        assertThat(duplicada.statusCode()).isEqualTo(409);
    }
}
