package com.placement.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "skill_gap_analyses")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SkillGapAnalysis {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "student_id")
    private User student;

    private Long jobId;
    private String targetRole;
    private double matchPercentage;

    @Column(columnDefinition = "TEXT")
    private String summary;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String responseJson;

    private String providerUsed;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "skill_gap_completed_tasks", joinColumns = @JoinColumn(name = "analysis_id"))
    @Column(name = "task_key")
    @Builder.Default
    private Set<String> completedTasks = new LinkedHashSet<>();

    @Builder.Default
    private Instant createdAt = Instant.now();
}
