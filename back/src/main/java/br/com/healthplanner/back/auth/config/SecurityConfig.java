package br.com.healthplanner.back.auth.config;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import br.com.healthplanner.back.auth.filter.JwtFilter;
import br.com.healthplanner.back.repository.UsuarioRepository;
import jakarta.servlet.http.HttpServletResponse;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, JwtUtil jwtUtil,
            TokensRevogados tokensRevogados) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)
            .cors(Customizer.withDefaults())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/login", "/logout", "/error").permitAll()
                // Gateway de SMS simulado: enviar e ver a caixa de saída é da recepção
                .requestMatchers("/sms", "/sms/**").hasRole("RECEPCAO")
                // Leitura: qualquer perfil logado; os controllers filtram o que médico e paciente veem
                .requestMatchers(HttpMethod.GET, "/**").authenticated()
                // O médico define o preço da própria consulta (o controller confere se é ele)
                .requestMatchers(HttpMethod.PUT, "/medicos/*/valor-consulta").hasAnyRole("RECEPCAO", "MEDICO")
                // O médico decide os próprios horários e remarca o que ficou fora deles
                .requestMatchers("/horarios/**").hasAnyRole("RECEPCAO", "MEDICO")
                .requestMatchers(HttpMethod.PUT, "/consultas/*/remarcar").hasAnyRole("RECEPCAO", "MEDICO")
                // O paciente pede consulta (ou desiste do pedido); a recepção aceita ou recusa
                .requestMatchers(HttpMethod.POST, "/pedidos").hasRole("PACIENTE")
                .requestMatchers(HttpMethod.DELETE, "/pedidos/*").hasRole("PACIENTE")
                .requestMatchers(HttpMethod.POST, "/pedidos/*/aceitar", "/pedidos/*/recusar").hasRole("RECEPCAO")
                // Cadastros, agendamentos e especialidades: só a recepção altera
                .anyRequest().hasRole("RECEPCAO"))
            .exceptionHandling(e -> e
                .authenticationEntryPoint((request, response, ex) ->
                    // Mesmo formato dos outros erros; o app trata 401 como sessão expirada
                    escreverErro(response, 401, "Token ausente ou inválido."))
                .accessDeniedHandler((request, response, ex) ->
                    escreverErro(response, 403, "Seu perfil não tem permissão para esta ação.")))
            .addFilterBefore(new JwtFilter(jwtUtil, tokensRevogados), UsernamePasswordAuthenticationFilter.class)
            .formLogin(AbstractHttpConfigurer::disable)
            .httpBasic(AbstractHttpConfigurer::disable)
            // o /logout padrão do Spring redireciona (302); o AuthController cuida dele
            .logout(AbstractHttpConfigurer::disable);

        return http.build();
    }

    private static void escreverErro(HttpServletResponse response, int status, String mensagem) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write("{\"erro\":\"" + mensagem + "\"}");
    }

    // O app roda no navegador (expo web) em outra porta, então precisa de CORS.
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOriginPatterns(List.of("*"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Content-Type", "Authorization"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Usuários vêm do banco; também evita o usuário com senha aleatória que o Spring criaria.
    @Bean
    public UserDetailsService userDetailsService(UsuarioRepository usuarios) {
        return email -> usuarios.findByEmailIgnoreCase(email)
                .map(u -> User.withUsername(u.getEmail())
                        .password(u.getSenha())
                        .roles(u.getPerfil().toUpperCase())
                        .build())
                .orElseThrow(() -> new UsernameNotFoundException(email));
    }
}
