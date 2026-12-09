package br.com.healthplanner.back;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

// Gateway de SMS simulado (SmsController): o segundo caminho do SMS.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class SmsGatewayTest {

    static final String SMS = "{\"telefone\":\"(16) 99999-0000\",\"mensagem\":\"HealthPlanner: consulta confirmada.\"}";

    @LocalServerPort
    private int port;

    @Test
    void recepcaoEnviaEOSmsApareceNaCaixaDeSaida() throws Exception {
        ApiCliente recepcao = new ApiCliente(port).entrar("recepcao@clinica.com", "clinica123");

        HttpResponse<String> r = recepcao.enviar("POST", "/sms", SMS);
        assertThat(r.statusCode()).isEqualTo(202);
        assertThat(ApiCliente.campo(r.body(), "status")).isEqualTo("enviado (simulado)");
        assertThat(ApiCliente.campo(r.body(), "telefone")).isEqualTo("16999990000");

        assertThat(recepcao.get("/sms").body()).contains("consulta confirmada");
    }

    @Test
    void recusaTelefoneEMensagemInvalidos() throws Exception {
        ApiCliente recepcao = new ApiCliente(port).entrar("recepcao@clinica.com", "clinica123");

        HttpResponse<String> semDdd = recepcao.enviar("POST", "/sms", "{\"telefone\":\"9999\",\"mensagem\":\"oi\"}");
        assertThat(semDdd.statusCode()).isEqualTo(400);
        assertThat(semDdd.body()).contains("DDD");

        HttpResponse<String> semTexto = recepcao.enviar("POST", "/sms", "{\"telefone\":\"16999990000\",\"mensagem\":\" \"}");
        assertThat(semTexto.statusCode()).isEqualTo(400);
    }

    @Test
    void soARecepcaoUsaOGateway() throws Exception {
        ApiCliente paciente = new ApiCliente(port).entrar("lucas@exemplo.com", "paciente123");
        assertThat(paciente.enviar("POST", "/sms", SMS).statusCode()).isEqualTo(403);
        assertThat(paciente.get("/sms").statusCode()).isEqualTo(403);
        assertThat(new ApiCliente(port).enviar("POST", "/sms", SMS).statusCode()).isEqualTo(401);
    }
}
