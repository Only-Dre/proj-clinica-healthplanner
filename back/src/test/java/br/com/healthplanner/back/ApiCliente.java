package br.com.healthplanner.back;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// Cliente HTTP mínimo para os testes falarem com a API de verdade, como o app faz.
class ApiCliente {

    private final HttpClient http = HttpClient.newHttpClient();
    private final String base;
    private String token;

    ApiCliente(int porta) {
        this.base = "http://localhost:" + porta;
    }

    ApiCliente entrar(String email, String senha) throws Exception {
        HttpResponse<String> resposta = enviar("POST", "/login",
                "{\"email\":\"" + email + "\",\"senha\":\"" + senha + "\"}");
        token = campo(resposta.body(), "token");
        return this;
    }

    String token() {
        return token;
    }

    HttpResponse<String> enviar(String metodo, String rota, String corpo) throws Exception {
        HttpRequest.Builder requisicao = HttpRequest.newBuilder(URI.create(base + rota))
                .header("Content-Type", "application/json")
                .method(metodo, corpo == null
                        ? HttpRequest.BodyPublishers.noBody()
                        : HttpRequest.BodyPublishers.ofString(corpo));
        if (token != null) requisicao.header("Authorization", "Bearer " + token);
        return http.send(requisicao.build(), HttpResponse.BodyHandlers.ofString());
    }

    HttpResponse<String> get(String rota) throws Exception {
        return enviar("GET", rota, null);
    }

    static String campo(String json, String nome) {
        Matcher m = Pattern.compile("\"" + nome + "\"\\s*:\\s*\"?([^\",}]*)").matcher(json);
        return m.find() ? m.group(1) : null;
    }
}
