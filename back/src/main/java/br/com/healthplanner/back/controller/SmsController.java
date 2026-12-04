package br.com.healthplanner.back.controller;

import static br.com.healthplanner.back.exception.Validacao.invalido;
import static br.com.healthplanner.back.exception.Validacao.vazio;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

// Gateway de SMS SIMULADO (Aula 13): o segundo caminho do SMS, em que o servidor
// envia sem o usuário tocar em "enviar". Nenhuma mensagem sai de verdade: ela
// fica na "caixa de saída" em memória (GET /sms), que some ao reiniciar a API.
// Trocar por um gateway real (Twilio, Zenvia...) muda só o método enviar().
//
// sms.gateway.disponivel=false simula o gateway fora do ar (503), para testar
// a reação do app a um serviço externo sem resposta.
@RestController
@RequestMapping("/sms")
public class SmsController {

    public record PedidoSms(String telefone, String mensagem) {
    }

    public record SmsEnviado(Long id, String telefone, String mensagem, LocalDateTime enviadoEm, String status) {
    }

    private static final int LIMITE_MENSAGEM = 480;

    private final List<SmsEnviado> caixaDeSaida = Collections.synchronizedList(new ArrayList<>());
    private final AtomicLong proximoId = new AtomicLong(1);
    private final boolean gatewayDisponivel;

    public SmsController(@Value("${sms.gateway.disponivel:true}") boolean gatewayDisponivel) {
        this.gatewayDisponivel = gatewayDisponivel;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    public SmsEnviado enviar(@RequestBody PedidoSms pedido) {
        if (pedido == null) throw invalido("Informe o telefone e a mensagem do SMS.");
        String telefone = pedido.telefone() == null ? "" : pedido.telefone().replaceAll("[^\\d+]", "");
        String digitos = telefone.replace("+", "");
        if (digitos.length() < 10 || digitos.length() > 13) {
            throw invalido("Informe um telefone com DDD (10 a 13 números).");
        }
        if (vazio(pedido.mensagem())) throw invalido("A mensagem do SMS é obrigatória.");
        if (pedido.mensagem().length() > LIMITE_MENSAGEM) {
            throw invalido("A mensagem do SMS pode ter no máximo " + LIMITE_MENSAGEM + " caracteres.");
        }
        if (!gatewayDisponivel) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "O gateway de SMS está fora do ar. Use o app de mensagens do aparelho.");
        }

        SmsEnviado sms = new SmsEnviado(proximoId.getAndIncrement(), telefone, pedido.mensagem().trim(),
                LocalDateTime.now(), "enviado (simulado)");
        caixaDeSaida.add(sms);
        return sms;
    }

    // Caixa de saída, da mais recente para a mais antiga (só a recepção)
    @GetMapping
    public List<SmsEnviado> listar() {
        synchronized (caixaDeSaida) {
            List<SmsEnviado> copia = new ArrayList<>(caixaDeSaida);
            Collections.reverse(copia);
            return copia;
        }
    }
}
