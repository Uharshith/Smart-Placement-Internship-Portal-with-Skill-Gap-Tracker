package com.placement.dto;

import com.placement.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public class AuthDtos {

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    /**
     * Public registration is restricted to Companies (ROLE_RECRUITER) and College T&P Faculty (ROLE_ADMIN).
     * Students must be registered by their College T&P Faculty before they can sign in.
     */
    public record RegisterRequest(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank String password,
            Role role,
            String collegeName,
            String department,
            String companyName,
            String industry,
            String companyWebsite,
            String companyLocation
    ) {}

    public record UserSummary(
            Long id,
            String fullName,
            String email,
            Role role,
            String collegeName,
            String rollNumber,
            String department,
            Double cgpa,
            Integer graduationYear,
            String companyName,
            String industry,
            String companyLocation
    ) {}

    public record AuthResponse(
            String token,
            UserSummary user
    ) {}
}
