package br.com.healthplanner.back;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class AuthControllerTest {

    @LocalServerPort
    private int port;

    @Test
    void deveAutenticarUsuarioValido() throws Exception {
        HttpResponse<String> response = new ApiCliente(port).enviar("POST", "/login",
                "{\"email\":\"recepcao@clinica.com\",\"senha\":\"clinica123\"}");

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.body()).contains("token");
        assertThat(response.body()).contains("recepcao@clinica.com");
        // o app compara o perfil em minúsculo (AgendaMedicoScreen)
        assertThat(ApiCliente.campo(response.body(), "perfil")).isEqualTo("recepcao");
    }

    @Test
    void deveNegarCredenciaisInvalidas() throws Exception {
        HttpResponse<String> response = new ApiCliente(port).enviar("POST", "/login",
                "{\"email\":\"recepcao@clinica.com\",\"senha\":\"senha-errada\"}");

        assertThat(response.statusCode()).isEqualTo(401);
        assertThat(ApiCliente.campo(response.body(), "erro")).isEqualTo("E-mail ou senha inválidos.");
    }

    @Test
    void deveExigirTokenNasRotasProtegidas() throws Exception {
        HttpResponse<String> response = new ApiCliente(port).get("/medicos");

        assertThat(response.statusCode()).isEqualTo(401);
        assertThat(response.body()).contains("\"erro\"");
    }

    @Test
    void deveRetornarPerfilDoMedico() throws Exception {
        ApiCliente medico = new ApiCliente(port).entrar("joao@clinica.com", "medico123");

        HttpResponse<String> response = medico.get("/perfil");

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(ApiCliente.campo(response.body(), "perfil")).isEqualTo("medico");
    }

    @Test
    void logoutDeveInvalidarOToken() throws Exception {
        ApiCliente cliente = new ApiCliente(port).entrar("recepcao@clinica.com", "clinica123");
        assertThat(cliente.get("/medicos").statusCode()).isEqualTo(200);

        assertThat(cliente.enviar("POST", "/logout", null).statusCode()).isEqualTo(204);

        assertThat(cliente.get("/medicos").statusCode()).isEqualTo(401);
    }
}
