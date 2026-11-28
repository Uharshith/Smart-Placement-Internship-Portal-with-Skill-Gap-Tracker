package com.placement.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String fullName;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    // College & Student academic fields
    private String collegeName;
    private String rollNumber;
    private String department;
    private Double cgpa;
    private Integer graduationYear;
    private String registeredByTpoEmail;

    // Company / Recruiter fields
    private String companyName;
    private String industry;
    private String companyWebsite;
    private String companyLocation;

    @Builder.Default
    private Instant createdAt = Instant.now();
}
