package br.com.healthplanner.back.controller;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicLong;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import br.com.healthplanner.back.dto.PatientDTO;

@RestController
public class PatientController {

    private final List<PatientDTO> patients = new CopyOnWriteArrayList<>();
    private final AtomicLong nextId = new AtomicLong(1);

    @GetMapping("/patients")
    public List<PatientDTO> showPatients() {
        return patients;
    }

    @PostMapping("/insertPatient")
    public PatientDTO insertPatient(@RequestBody PatientDTO patient) {
        PatientDTO newPatient = new PatientDTO();
        newPatient.setId(nextId.getAndIncrement());
        newPatient.setName(patient.getName());
        newPatient.setCpf(patient.getCpf());
        newPatient.setPhone(patient.getPhone());
        newPatient.setEmail(patient.getEmail());
        newPatient.setHistory(patient.getHistory());
        patients.add(newPatient);
        return newPatient;
    }

}
