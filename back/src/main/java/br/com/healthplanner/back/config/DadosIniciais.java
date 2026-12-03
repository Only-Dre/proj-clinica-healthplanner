package br.com.healthplanner.back.config;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import br.com.healthplanner.back.auth.config.Acesso;
import br.com.healthplanner.back.model.Consulta;
import br.com.healthplanner.back.model.Especialidade;
import br.com.healthplanner.back.model.Horario;
import br.com.healthplanner.back.model.Medico;
import br.com.healthplanner.back.model.Paciente;
import br.com.healthplanner.back.model.Usuario;
import br.com.healthplanner.back.repository.ConsultaRepository;
import br.com.healthplanner.back.repository.EspecialidadeRepository;
import br.com.healthplanner.back.repository.HorarioRepository;
import br.com.healthplanner.back.repository.MedicoRepository;
import br.com.healthplanner.back.repository.PacienteRepository;
import br.com.healthplanner.back.repository.UsuarioRepository;

// Preenche o banco vazio com os mesmos dados de exemplo dos mocks do app
// (front/servidor/auth-api.js e front/db_clinica.json). Tabelas que já têm
// dados não são tocadas, exceto pelos usuários de teste (criados se faltarem)
// e pelo status das consultas antigas.
@Component
public class DadosIniciais implements CommandLineRunner {

    private final UsuarioRepository usuarios;
    private final MedicoRepository medicos;
    private final PacienteRepository pacientes;
    private final EspecialidadeRepository especialidades;
    private final HorarioRepository horarios;
    private final ConsultaRepository consultas;
    private final PasswordEncoder passwordEncoder;

    public DadosIniciais(UsuarioRepository usuarios, MedicoRepository medicos, PacienteRepository pacientes,
            EspecialidadeRepository especialidades, HorarioRepository horarios, ConsultaRepository consultas,
            PasswordEncoder passwordEncoder) {
        this.usuarios = usuarios;
        this.medicos = medicos;
        this.pacientes = pacientes;
        this.especialidades = especialidades;
        this.horarios = horarios;
        this.consultas = consultas;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (especialidades.count() == 0) {
            especialidades.saveAll(List.of("Cardiologia", "Pediatria", "Dermatologia", "Ginecologia",
                    "Neurologia", "Oftalmologia", "Clínica Geral").stream().map(Especialidade::new).toList());
        }

        if (medicos.count() == 0) {
            List<Medico> salvos = medicos.saveAll(List.of(
                    medico("João de Oliveira", "Cardiologia", "12345/MG", "joao@clinica.com", "(31) 98765-4321",
                            "Rua A", "100", "Belo Horizonte", "MG", "30110-000", "250.00"),
                    medico("Antônio de Oliveira", "Pediatria", "23456/MG", "antonio@clinica.com", "(31) 99876-5432",
                            "Av. B", "200", "Belo Horizonte", "MG", "30120-000", "180.00"),
                    medico("Maria da Silva", "Dermatologia", "34567/SP", "maria@clinica.com", "(11) 97654-3210",
                            "Rua C", "300", "São Paulo", "SP", "01001-000", "220.00"),
                    medico("Beatriz Souza", "Ginecologia", "45678/RJ", "beatriz@clinica.com", "(21) 96543-2109",
                            "Av. D", "400", "Rio de Janeiro", "RJ", "20010-000", "230.00"),
                    medico("Carlos Santos", "Neurologia", "56789/BA", "carlos@clinica.com", "(71) 95432-1098",
                            "Praça E", "500", "Salvador", "BA", "40010-000", "300.00")));

            if (horarios.count() == 0) {
                horarios.saveAll(List.of(
                        new Horario(salvos.get(0).getId(), "Segunda-feira", "08:00", "12:00"),
                        new Horario(salvos.get(0).getId(), "Quarta-feira", "14:00", "18:00"),
                        new Horario(salvos.get(1).getId(), "Terça-feira", "09:00", "13:00"),
                        new Horario(salvos.get(2).getId(), "Quinta-feira", "13:00", "17:00")));
            }
        }

        if (pacientes.count() == 0) {
            pacientes.saveAll(List.of(
                    paciente("Lucas Pereira", "111.111.111-11", "1990-04-12", "(31) 91111-1111", "lucas@exemplo.com"),
                    paciente("Fernanda Lima", "222.222.222-22", "1985-09-03", "(31) 92222-2222", "fernanda@exemplo.com"),
                    paciente("Rafael Costa", "333.333.333-33", "2001-01-27", "(31) 93333-3333", "rafael@exemplo.com"),
                    paciente("Juliana Alves", "444.444.444-44", "1978-11-30", "(31) 94444-4444", "juliana@exemplo.com")));
        }

        // Usuários de teste, um por perfil (os botões de acesso rápido do login usam estes).
        // O médico e o paciente são ligados ao cadastro com o mesmo e-mail.
        garantirUsuario("Recepção", "recepcao@clinica.com", "clinica123", Acesso.RECEPCAO);
        garantirUsuario("Dr. João", "joao@clinica.com", "medico123", Acesso.MEDICO);
        garantirUsuario("Lucas Pereira", "lucas@exemplo.com", "paciente123", Acesso.PACIENTE);

        // Consultas gravadas antes do campo status existir contam como agendadas
        List<Consulta> semStatus = consultas.findByStatusIsNull();
        semStatus.forEach(c -> c.setStatus(Consulta.AGENDADA));
        consultas.saveAll(semStatus);
    }

    private void garantirUsuario(String nome, String email, String senha, String perfil) {
        Usuario usuario = usuarios.findByEmailIgnoreCase(email)
                .orElseGet(() -> new Usuario(nome, email, passwordEncoder.encode(senha), perfil));
        if (usuario.temPerfil(Acesso.MEDICO) && usuario.getMedicoId() == null) {
            medicos.findFirstByEmailIgnoreCase(email).ifPresent(m -> usuario.setMedicoId(m.getId()));
        }
        if (usuario.temPerfil(Acesso.PACIENTE) && usuario.getPacienteId() == null) {
            pacientes.findFirstByEmailIgnoreCase(email).ifPresent(p -> usuario.setPacienteId(p.getId()));
        }
        usuarios.save(usuario);
    }

    private static Medico medico(String nome, String especialidade, String crm, String email, String telefone,
            String logradouro, String numero, String cidade, String uf, String cep, String valorConsulta) {
        Medico m = new Medico();
        m.setNome(nome);
        m.setEspecialidade(especialidade);
        m.setCrm(crm);
        m.setEmail(email);
        m.setTelefone(telefone);
        m.setLogradouro(logradouro);
        m.setNumero(numero);
        m.setEndereco(logradouro + ", " + numero);
        m.setCidade(cidade);
        m.setUf(uf);
        m.setCep(cep);
        m.setValorConsulta(new BigDecimal(valorConsulta));
        return m;
    }

    private static Paciente paciente(String nome, String cpf, String dataNascimento, String telefone, String email) {
        Paciente p = new Paciente();
        p.setNome(nome);
        p.setCpf(cpf);
        p.setDataNascimento(dataNascimento);
        p.setTelefone(telefone);
        p.setEmail(email);
        return p;
    }
}
