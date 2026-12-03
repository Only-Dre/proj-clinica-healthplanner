package br.com.healthplanner.back.auth.controller;

import java.security.Principal;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import br.com.healthplanner.back.auth.dto.LoginRequest;
import br.com.healthplanner.back.auth.dto.LoginResponse;
import br.com.healthplanner.back.auth.dto.UsuarioResponse;
import br.com.healthplanner.back.auth.filter.JwtFilter;
import br.com.healthplanner.back.auth.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;

@RestController
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.autenticar(request.getEmail(), request.getSenha()));
    }

    // Responde 204 mesmo sem token válido, como o mock auth-api.js
    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        authService.encerrar(JwtFilter.extrairToken(request));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/perfil")
    public UsuarioResponse perfil(Principal principal) {
        return authService.perfil(principal.getName());
    }
}
