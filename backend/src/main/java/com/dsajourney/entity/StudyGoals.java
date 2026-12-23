package com.dsajourney.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "study_goals", uniqueConstraints = {
        @UniqueConstraint(name = "uk_study_goals_user", columnNames = "user_id")
})
public class StudyGoals {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, foreignKey = @ForeignKey(name = "fk_study_goals_user"))
    private User user;

    @Column(name = "daily_target", nullable = false)
    private Integer dailyTarget = 3;

    @Column(name = "weekly_target", nullable = false)
    private Integer weeklyTarget = 21;

    @Column(name = "target_completion_date")
    private LocalDate targetCompletionDate;

    @Column(name = "revision_intervals", nullable = false, length = 100)
    private String revisionIntervals = "1,3,7,14";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public Integer getDailyTarget() { return dailyTarget; }
    public void setDailyTarget(Integer dailyTarget) { this.dailyTarget = dailyTarget; }
    public Integer getWeeklyTarget() { return weeklyTarget; }
    public void setWeeklyTarget(Integer weeklyTarget) { this.weeklyTarget = weeklyTarget; }
    public LocalDate getTargetCompletionDate() { return targetCompletionDate; }
    public void setTargetCompletionDate(LocalDate targetCompletionDate) { this.targetCompletionDate = targetCompletionDate; }
    public String getRevisionIntervals() { return revisionIntervals; }
    public void setRevisionIntervals(String revisionIntervals) { this.revisionIntervals = revisionIntervals; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
