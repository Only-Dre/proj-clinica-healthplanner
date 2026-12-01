package br.com.healthplanner.back.controller;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicLong;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import br.com.healthplanner.back.dto.DoctorDTO;


@RestController
public class DoctorController {

    private final List<DoctorDTO> doctors = new CopyOnWriteArrayList<>();
    private final AtomicLong nextId = new AtomicLong(1);

    @GetMapping("/doctors")
    public List<DoctorDTO> showDoctors() {
        return doctors;
    }

    @PostMapping("/insertDoctor")
    public DoctorDTO insertDoctor(@RequestBody DoctorDTO doctor) {
        DoctorDTO newDoctor = new DoctorDTO();
        newDoctor.setId(nextId.getAndIncrement());
        newDoctor.setName(doctor.getName());
        newDoctor.setCpf(doctor.getCpf());
        newDoctor.setPhone(doctor.getPhone());
        newDoctor.setSpecialty(doctor.getSpecialty());
        doctors.add(newDoctor);
        return newDoctor;
    }

}
