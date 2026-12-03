package br.com.healthplanner.back.model;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

// Os nomes de médico e paciente ficam gravados junto para a lista
// continuar legível mesmo se o cadastro mudar.
@Entity
public class Consulta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long medicoId;

    private String medicoNome;

    @Column(nullable = false)
    private Long pacienteId;

    private String pacienteNome;

    // AAAA-MM-DD
    @Column(nullable = false)
    private String data;

    // HH:MM
    @Column(nullable = false)
    private String hora;

    // ID do lembrete local agendado no aparelho (expo-notifications)
    private String notificationId;

    // Antecedência escolhida para o lembrete, em minutos (0 = sem lembrete)
    private Integer lembreteMinutos;

    // Cancelar não apaga: a consulta fica no histórico com status "cancelada".
    // "Realizada" não é gravado: é uma consulta agendada cuja data já passou.
    public static final String AGENDADA = "agendada";
    public static final String CANCELADA = "cancelada";

    private String status;

    // Valor cobrado, copiado do médico ao marcar (mudar o preço depois não altera o histórico)
    @Column(precision = 10, scale = 2)
    private BigDecimal valor;

    // true quando o médico mudou os horários e a consulta ficou fora do atendimento:
    // o médico precisa remarcá-la (PUT /consultas/{id}/remarcar)
    private Boolean precisaRemarcar;

    public Consulta() {
    }

    public Boolean getPrecisaRemarcar() {
        return precisaRemarcar;
    }

    public void setPrecisaRemarcar(Boolean precisaRemarcar) {
        this.precisaRemarcar = precisaRemarcar;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public BigDecimal getValor() {
        return valor;
    }

    public void setValor(BigDecimal valor) {
        this.valor = valor;
    }

    public Integer getLembreteMinutos() {
        return lembreteMinutos;
    }

    public void setLembreteMinutos(Integer lembreteMinutos) {
        this.lembreteMinutos = lembreteMinutos;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getMedicoId() {
        return medicoId;
    }

    public void setMedicoId(Long medicoId) {
        this.medicoId = medicoId;
    }

    public String getMedicoNome() {
        return medicoNome;
    }

    public void setMedicoNome(String medicoNome) {
        this.medicoNome = medicoNome;
    }

    public Long getPacienteId() {
        return pacienteId;
    }

    public void setPacienteId(Long pacienteId) {
        this.pacienteId = pacienteId;
    }

    public String getPacienteNome() {
        return pacienteNome;
    }

    public void setPacienteNome(String pacienteNome) {
        this.pacienteNome = pacienteNome;
    }

    public String getData() {
        return data;
    }

    public void setData(String data) {
        this.data = data;
    }

    public String getHora() {
        return hora;
    }

    public void setHora(String hora) {
        this.hora = hora;
    }

    public String getNotificationId() {
        return notificationId;
    }

    public void setNotificationId(String notificationId) {
        this.notificationId = notificationId;
    }
}
