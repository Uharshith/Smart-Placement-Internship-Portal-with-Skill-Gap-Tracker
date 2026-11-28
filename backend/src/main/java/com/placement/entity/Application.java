package com.placement.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(
    name = "applications",
    uniqueConstraints = @UniqueConstraint(columnNames = {"job_id", "student_id"})
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Application {

    public enum Status {
        APPLIED, SHORTLISTED, INTERVIEW, OFFERED, REJECTED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "job_id")
    private JobPosting job;

    @ManyToOne(optional = false)
    @JoinColumn(name = "student_id")
    private User student;

    private double matchScore;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "application_matched_skills", joinColumns = @JoinColumn(name = "application_id"))
    @Column(name = "skill")
    @Builder.Default
    private Set<String> matchedSkills = new LinkedHashSet<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "application_missing_skills", joinColumns = @JoinColumn(name = "application_id"))
    @Column(name = "skill")
    @Builder.Default
    private Set<String> missingSkills = new LinkedHashSet<>();

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Status status = Status.APPLIED;

    @Column(columnDefinition = "TEXT")
    private String coverNote;

    @Builder.Default
    private Instant appliedAt = Instant.now();
}
