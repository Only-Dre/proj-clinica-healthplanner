package br.com.healthplanner.back.exception;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

// Atalhos de validação usados pelos controllers. As mensagens vão direto
// para a tela do app, por isso são frases completas em português.
public final class Validacao {

    private static final Pattern DATA = Pattern.compile("^\\d{4}-\\d{2}-\\d{2}$");
    private static final Pattern HORA = Pattern.compile("^([01]\\d|2[0-3]):[0-5]\\d$");

    private Validacao() {
    }

    public static boolean vazio(String valor) {
        return valor == null || valor.isBlank();
    }

    public static boolean dataValida(String valor) {
        if (valor == null || !DATA.matcher(valor).matches()) return false;
        try {
            LocalDate.parse(valor);
            return true;
        } catch (DateTimeParseException e) {
            return false;
        }
    }

    public static boolean horaValida(String valor) {
        return valor != null && HORA.matcher(valor).matches();
    }

    public static LocalTime hora(String valor) {
        return LocalTime.parse(valor);
    }

    public static ResponseStatusException invalido(String mensagem) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, mensagem);
    }

    public static ResponseStatusException naoEncontrado(String mensagem) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, mensagem);
    }

    public static ResponseStatusException conflito(String mensagem) {
        return new ResponseStatusException(HttpStatus.CONFLICT, mensagem);
    }
}
