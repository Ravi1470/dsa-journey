package com.dsajourney.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "revision", uniqueConstraints = {
        @UniqueConstraint(name = "uk_revision_user_question", columnNames = {"user_id", "question_id"})
}, indexes = {
        @Index(name = "idx_revision_user_next_date", columnList = "user_id, next_revision_date")
})
public class Revision {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, foreignKey = @ForeignKey(name = "fk_revision_user"))
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "question_id", nullable = false, foreignKey = @ForeignKey(name = "fk_revision_question"))
    private Question question;

    @Column(name = "revision_count", nullable = false)
    private Integer revisionCount = 0;

    @Column(name = "last_revision_date")
    private LocalDate lastRevisionDate;

    @Column(name = "next_revision_date")
    private LocalDate nextRevisionDate;

    @Column(columnDefinition = "TEXT")
    private String notes;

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
    public Question getQuestion() { return question; }
    public void setQuestion(Question question) { this.question = question; }
    public Integer getRevisionCount() { return revisionCount; }
    public void setRevisionCount(Integer revisionCount) { this.revisionCount = revisionCount; }
    public LocalDate getLastRevisionDate() { return lastRevisionDate; }
    public void setLastRevisionDate(LocalDate lastRevisionDate) { this.lastRevisionDate = lastRevisionDate; }
    public LocalDate getNextRevisionDate() { return nextRevisionDate; }
    public void setNextRevisionDate(LocalDate nextRevisionDate) { this.nextRevisionDate = nextRevisionDate; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
