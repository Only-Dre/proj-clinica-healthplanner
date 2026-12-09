package br.com.healthplanner.back.exception;

// Violação de regra de negócio (agendamento e cancelamento de consultas).
// O ErroHandler devolve 400 com { "mensagem": "..." }.
public class ValidacaoException extends RuntimeException {

    public ValidacaoException(String mensagem) {
        super(mensagem);
    }
}
