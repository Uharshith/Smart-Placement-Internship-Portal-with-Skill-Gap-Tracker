package com.placement.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "student_profiles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false)
    @JoinColumn(name = "user_id", unique = true)
    private User user;

    private String headline;
    private String targetRole;
    private String resumeFileName;

    @Column(columnDefinition = "TEXT")
    private String resumeText;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "student_skills", joinColumns = @JoinColumn(name = "profile_id"))
    @Column(name = "skill")
    @Builder.Default
    private Set<String> skills = new LinkedHashSet<>();

    private String githubUrl;
    private String linkedinUrl;

    @Builder.Default
    private double readinessScore = 0.0;

    @Builder.Default
    private int atsScore = 0;

    @Column(columnDefinition = "TEXT")
    private String atsBreakdownJson;

    @Builder.Default
    private Instant updatedAt = Instant.now();
}
