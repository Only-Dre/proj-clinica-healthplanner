package br.com.healthplanner.back.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

// Pedido de consulta feito pelo paciente: fica pendente até a recepção aceitar
// (cria a consulta) ou recusar (com motivo). O paciente pode desistir enquanto pendente.
@Entity
public class PedidoConsulta {

    public static final String PENDENTE = "pendente";
    public static final String ACEITO = "aceito";
    public static final String RECUSADO = "recusado";
    public static final String CANCELADO = "cancelado";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long pacienteId;

    private String pacienteNome;

    @Column(nullable = false)
    private Long medicoId;

    private String medicoNome;

    // Dia e horário pedidos (AAAA-MM-DD / HH:MM)
    @Column(nullable = false)
    private String data;

    @Column(nullable = false)
    private String hora;

    @Column(length = 500)
    private String observacao;

    @Column(nullable = false)
    private String status;

    @Column(length = 500)
    private String motivoRecusa;

    // Consulta criada quando a recepção aceita
    private Long consultaId;

    // Data e hora do pedido (ISO), para a recepção atender por ordem de chegada
    private String criadoEm;

    public PedidoConsulta() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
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

    public String getObservacao() {
        return observacao;
    }

    public void setObservacao(String observacao) {
        this.observacao = observacao;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getMotivoRecusa() {
        return motivoRecusa;
    }

    public void setMotivoRecusa(String motivoRecusa) {
        this.motivoRecusa = motivoRecusa;
    }

    public Long getConsultaId() {
        return consultaId;
    }

    public void setConsultaId(Long consultaId) {
        this.consultaId = consultaId;
    }

    public String getCriadoEm() {
        return criadoEm;
    }

    public void setCriadoEm(String criadoEm) {
        this.criadoEm = criadoEm;
    }
}
