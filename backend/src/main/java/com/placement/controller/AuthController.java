package com.placement.controller;

import com.placement.dto.AuthDtos.*;
import com.placement.entity.Role;
import com.placement.entity.User;
import com.placement.repository.UserRepository;
import com.placement.security.JwtService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    /**
     * Public registration is allowed ONLY for Companies (ROLE_RECRUITER) and College T&P Faculty (ROLE_ADMIN).
     * Students must be registered by their College T&P Faculty first.
     */
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        Role role = req.role() != null ? req.role() : Role.ROLE_RECRUITER;
        if (role == Role.ROLE_STUDENT) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Students cannot self-register. Please ask your College T&P Faculty to register your student details first."
            );
        }

        if (userRepository.existsByEmailIgnoreCase(req.email())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
        }

        if (role == Role.ROLE_ADMIN && (req.collegeName() == null || req.collegeName().isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "College Name is required for T&P Faculty registration");
        }
        if (role == Role.ROLE_RECRUITER && (req.companyName() == null || req.companyName().isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Company Name is required for Company registration");
        }

        User user = User.builder()
                .fullName(req.fullName().trim())
                .email(req.email().trim().toLowerCase())
                .passwordHash(passwordEncoder.encode(req.password()))
                .role(role)
                .collegeName(req.collegeName() != null ? req.collegeName().trim() : null)
                .department(req.department() != null ? req.department().trim() : (role == Role.ROLE_ADMIN ? "Training & Placement Cell" : null))
                .companyName(req.companyName() != null ? req.companyName().trim() : null)
                .industry(req.industry() != null ? req.industry().trim() : null)
                .companyWebsite(req.companyWebsite() != null ? req.companyWebsite().trim() : null)
                .companyLocation(req.companyLocation() != null ? req.companyLocation().trim() : null)
                .build();

        user = userRepository.save(user);
        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toSummary(user));
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toSummary(user));
    }

    @GetMapping("/me")
    public UserSummary me(@AuthenticationPrincipal User user) {
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not authenticated");
        }
        return toSummary(user);
    }

    public static UserSummary toSummary(User user) {
        return new UserSummary(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getCollegeName(),
                user.getRollNumber(),
                user.getDepartment(),
                user.getCgpa(),
                user.getGraduationYear(),
                user.getCompanyName(),
                user.getIndustry(),
                user.getCompanyLocation()
        );
    }
}
