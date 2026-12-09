package br.com.healthplanner.back.model;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

// Os nomes de médico e paciente ficam gravados junto para a lista
// continuar legível mesmo se o cadastro mudar.
@Entity
public class Consulta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // O app lê e grava os ids (medicoId/pacienteId); as relações abaixo usam as
    // mesmas colunas, somente leitura, com chave estrangeira na migration V2.
    @Column(name = "medico_id", nullable = false)
    private Long medicoId;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "medico_id", insertable = false, updatable = false)
    private Medico medico;

    private String medicoNome;

    @Column(name = "paciente_id", nullable = false)
    private Long pacienteId;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paciente_id", insertable = false, updatable = false)
    private Paciente paciente;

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

    // Preenchido só quando a consulta é cancelada
    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private MotivoCancelamento motivoCancelamento;

    // Duração fixa de toda consulta
    public static final int DURACAO_MINUTOS = 60;

    // Valor cobrado, copiado do médico ao marcar (mudar o preço depois não altera o histórico)
    @Column(precision = 10, scale = 2)
    private BigDecimal valor;

    // true quando o médico mudou os horários e a consulta ficou fora do atendimento:
    // o médico precisa remarcá-la (PUT /consultas/{id}/remarcar)
    private Boolean precisaRemarcar;

    public Consulta() {
    }

    // data + hora juntas (AAAA-MM-DDTHH:MM), ou null se alguma for inválida
    public LocalDateTime getDataHora() {
        if (data == null || hora == null) return null;
        try {
            return LocalDate.parse(data).atTime(LocalTime.parse(hora));
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    // Com duração fixa de 1 h, duas consultas se sobrepõem se começam a menos de 1 h uma da outra
    public boolean sobrepoe(LocalDateTime inicio) {
        LocalDateTime meu = getDataHora();
        return meu != null && inicio != null
                && Math.abs(Duration.between(meu, inicio).toMinutes()) < DURACAO_MINUTOS;
    }

    public boolean isCancelada() {
        return CANCELADA.equals(status);
    }

    public void cancelar(MotivoCancelamento motivo) {
        this.status = CANCELADA;
        this.motivoCancelamento = motivo;
        this.precisaRemarcar = false;
    }

    public MotivoCancelamento getMotivoCancelamento() {
        return motivoCancelamento;
    }

    public void setMotivoCancelamento(MotivoCancelamento motivoCancelamento) {
        this.motivoCancelamento = motivoCancelamento;
    }

    public Medico getMedico() {
        return medico;
    }

    public Paciente getPaciente() {
        return paciente;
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
