package br.com.healthplanner.back;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.time.LocalDate;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

import br.com.healthplanner.back.model.Usuario;
import br.com.healthplanner.back.repository.UsuarioRepository;

// Dados iniciais: médico 1 (joao@clinica.com) e paciente 1 (lucas@exemplo.com)
// têm login. O banco é compartilhado entre os testes: a paciente 2 (Fernanda)
// nunca é marcada com o médico 1, para conferir que ele não a vê.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class PerfisTest {

    @LocalServerPort
    private int port;

    @Autowired
    private UsuarioRepository usuarios;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private ApiCliente recepcao;
    private ApiCliente medico;
    private ApiCliente paciente;

    @BeforeEach
    void entrar() throws Exception {
        recepcao = new ApiCliente(port).entrar("recepcao@clinica.com", "clinica123");
        medico = new ApiCliente(port).entrar("joao@clinica.com", "medico123");
        paciente = new ApiCliente(port).entrar("lucas@exemplo.com", "paciente123");
    }

    private String agendar(int medicoId, int pacienteId, int diasAFrente, String hora) throws Exception {
        String data = LocalDate.now().plusDays(diasAFrente).toString();
        HttpResponse<String> r = recepcao.enviar("POST", "/consultas", "{\"medicoId\":" + medicoId
                + ",\"pacienteId\":" + pacienteId + ",\"data\":\"" + data + "\",\"hora\":\"" + hora + "\"}");
        assertThat(r.statusCode()).isEqualTo(201);
        return ApiCliente.campo(r.body(), "id");
    }

    @Test
    void loginDevolveOCadastroLigadoAoPerfil() throws Exception {
        HttpResponse<String> r = new ApiCliente(port).enviar("POST", "/login",
                "{\"email\":\"lucas@exemplo.com\",\"senha\":\"paciente123\"}");
        assertThat(ApiCliente.campo(r.body(), "perfil")).isEqualTo("paciente");
        assertThat(ApiCliente.campo(r.body(), "pacienteId")).isEqualTo("1");
        assertThat(ApiCliente.campo(medico.get("/perfil").body(), "medicoId")).isEqualTo("1");
    }

    @Test
    void medicoSoVeOsPacientesQueAtendeEOHistoricoFica() throws Exception {
        String id = agendar(1, 3, 20, "08:00");
        agendar(4, 2, 20, "08:00"); // de outro médico

        String meusPacientes = medico.get("/pacientes").body();
        assertThat(meusPacientes).contains("Rafael Costa").doesNotContain("Fernanda Lima");
        assertThat(medico.get("/pacientes/2").statusCode()).isEqualTo(403);
        assertThat(medico.get("/consultas").body()).doesNotContain("\"medicoId\":4");

        // Cancelada continua no histórico e o paciente continua na lista do médico
        assertThat(recepcao.enviar("DELETE", "/consultas/" + id, null).statusCode()).isEqualTo(204);
        String historico = medico.get("/consultas?pacienteId=3").body();
        assertThat(historico).contains("\"status\":\"cancelada\"");
        assertThat(medico.get("/pacientes").body()).contains("Rafael Costa");

        // O horário cancelado fica livre de novo
        agendar(1, 4, 20, "08:00");
    }

    @Test
    void pacienteSoVeAsProprias() throws Exception {
        agendar(2, 1, 30, "09:00");
        agendar(2, 4, 30, "09:30");

        String minhas = paciente.get("/consultas").body();
        assertThat(minhas).contains("\"pacienteId\":1").doesNotContain("\"pacienteId\":4");
        assertThat(paciente.get("/pacientes").body()).contains("Lucas Pereira").doesNotContain("Juliana");
        assertThat(paciente.get("/pacientes/4").statusCode()).isEqualTo(403);
    }

    @Test
    void medicoEPacienteNaoAlteramCadastrosNemAgenda() throws Exception {
        String data = LocalDate.now().plusDays(5).toString();
        String consulta = "{\"medicoId\":1,\"pacienteId\":1,\"data\":\"" + data + "\",\"hora\":\"10:00\"}";
        assertThat(paciente.enviar("POST", "/consultas", consulta).statusCode()).isEqualTo(403);
        assertThat(medico.enviar("POST", "/consultas", consulta).statusCode()).isEqualTo(403);
        assertThat(medico.enviar("DELETE", "/pacientes/1", null).statusCode()).isEqualTo(403);
        HttpResponse<String> r = paciente.enviar("POST", "/especialidades", "{\"nome\":\"X\"}");
        assertThat(r.statusCode()).isEqualTo(403);
        assertThat(ApiCliente.campo(r.body(), "erro")).contains("permissão");
    }

    @Test
    void medicoDefineOProprioPrecoEAConsultaGuardaOValor() throws Exception {
        HttpResponse<String> r = medico.enviar("PUT", "/medicos/1/valor-consulta", "{\"valorConsulta\":275.5}");
        assertThat(r.statusCode()).isEqualTo(200);
        assertThat(ApiCliente.campo(r.body(), "valorConsulta")).isEqualTo("275.50");

        assertThat(medico.enviar("PUT", "/medicos/2/valor-consulta", "{\"valorConsulta\":10}").statusCode())
                .isEqualTo(403);
        assertThat(paciente.enviar("PUT", "/medicos/1/valor-consulta", "{\"valorConsulta\":10}").statusCode())
                .isEqualTo(403);
        assertThat(medico.enviar("PUT", "/medicos/1/valor-consulta", "{\"valorConsulta\":0}").statusCode())
                .isEqualTo(400);

        String id = agendar(1, 3, 40, "15:00");
        assertThat(ApiCliente.campo(recepcao.get("/consultas/" + id).body(), "valor")).isEqualTo("275.50");

        // Mudar o preço depois não altera a consulta já marcada
        medico.enviar("PUT", "/medicos/1/valor-consulta", "{\"valorConsulta\":300}");
        assertThat(ApiCliente.campo(recepcao.get("/consultas/" + id).body(), "valor")).isEqualTo("275.50");
    }

    @Test
    void loginLigaOMedicoAoCadastroCriadoDepoisDoUsuario() throws Exception {
        usuarios.save(new Usuario("Dra. Ana", "ana.teste@clinica.com", passwordEncoder.encode("ana123"), "medico"));
        HttpResponse<String> criado = recepcao.enviar("POST", "/medicos",
                "{\"nome\":\"Ana Teste\",\"especialidade\":\"Pediatria\",\"email\":\"ana.teste@clinica.com\"}");
        String medicoId = ApiCliente.campo(criado.body(), "id");

        ApiCliente ana = new ApiCliente(port).entrar("ana.teste@clinica.com", "ana123");
        assertThat(ApiCliente.campo(ana.get("/perfil").body(), "medicoId")).isEqualTo(medicoId);
        assertThat(ana.enviar("PUT", "/medicos/" + medicoId + "/valor-consulta", "{\"valorConsulta\":150}")
                .statusCode()).isEqualTo(200);
    }

    @Test
    void cancelarConsultaInexistenteDevolve404() throws Exception {
        assertThat(recepcao.enviar("DELETE", "/consultas/999999", null).statusCode()).isEqualTo(404);
    }
}
