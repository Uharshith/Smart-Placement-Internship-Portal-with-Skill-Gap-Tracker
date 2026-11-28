package com.placement.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "placement_drives")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PlacementDrive {

    public enum DriveStatus {
        UPCOMING, ONGOING, COMPLETED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String company;

    @Column(nullable = false)
    private String title;

    private LocalDate driveDate;
    private String venueOrLink;

    @Builder.Default
    private double minCgpa = 6.5;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "drive_eligible_branches", joinColumns = @JoinColumn(name = "drive_id"))
    @Column(name = "branch")
    @Builder.Default
    private Set<String> eligibleBranches = new LinkedHashSet<>();

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private DriveStatus status = DriveStatus.UPCOMING;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Builder.Default
    private Instant createdAt = Instant.now();
}
