package br.com.healthplanner.back.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

@Entity
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nome;

    @Column(nullable = false, unique = true)
    private String email;

    // hash BCrypt; nunca sai da API (as respostas usam UsuarioResponse)
    @Column(nullable = false)
    private String senha;

    // "recepcao", "medico" ou "paciente", em minúsculo: o app compara com esses valores
    @Column(nullable = false)
    private String perfil;

    // Cadastro ligado ao login: médico (perfil medico) ou paciente (perfil paciente)
    private Long medicoId;
    private Long pacienteId;

    public Usuario() {
    }

    public boolean temPerfil(String perfil) {
        return perfil.equals(this.perfil);
    }

    public Long getMedicoId() {
        return medicoId;
    }

    public void setMedicoId(Long medicoId) {
        this.medicoId = medicoId;
    }

    public Long getPacienteId() {
        return pacienteId;
    }

    public void setPacienteId(Long pacienteId) {
        this.pacienteId = pacienteId;
    }

    public Usuario(String nome, String email, String senha, String perfil) {
        this.nome = nome;
        this.email = email;
        this.senha = senha;
        this.perfil = perfil;
    }

    public Long getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }

    public String getEmail() {
        return email;
    }

    public String getSenha() {
        return senha;
    }

    public String getPerfil() {
        return perfil;
    }
}
