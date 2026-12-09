package br.com.healthplanner.back;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

// Gateway de SMS simulado fora do ar: o app recebe 503 com uma mensagem pronta.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "sms.gateway.disponivel=false")
@ActiveProfiles("test")
class SmsGatewayForaDoArTest {

    @LocalServerPort
    private int port;

    @Test
    void responde503ComMensagemParaOApp() throws Exception {
        ApiCliente recepcao = new ApiCliente(port).entrar("recepcao@clinica.com", "clinica123");

        HttpResponse<String> r = recepcao.enviar("POST", "/sms", SmsGatewayTest.SMS);
        assertThat(r.statusCode()).isEqualTo(503);
        assertThat(ApiCliente.campo(r.body(), "erro")).contains("fora do ar");
    }
}
