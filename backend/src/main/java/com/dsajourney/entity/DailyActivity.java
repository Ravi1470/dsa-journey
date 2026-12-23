package com.dsajourney.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "daily_activity", uniqueConstraints = {
        @UniqueConstraint(name = "uk_daily_activity_user_date", columnNames = {"user_id", "activity_date"})
}, indexes = {
        @Index(name = "idx_daily_activity_user_date", columnList = "user_id, activity_date")
})
public class DailyActivity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, foreignKey = @ForeignKey(name = "fk_daily_activity_user"))
    private User user;

    @Column(name = "activity_date", nullable = false)
    private LocalDate activityDate;

    @Column(name = "questions_solved", nullable = false)
    private Integer questionsSolved = 0;

    @Column(name = "questions_revised", nullable = false)
    private Integer questionsRevised = 0;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public LocalDate getActivityDate() { return activityDate; }
    public void setActivityDate(LocalDate activityDate) { this.activityDate = activityDate; }
    public Integer getQuestionsSolved() { return questionsSolved; }
    public void setQuestionsSolved(Integer questionsSolved) { this.questionsSolved = questionsSolved; }
    public Integer getQuestionsRevised() { return questionsRevised; }
    public void setQuestionsRevised(Integer questionsRevised) { this.questionsRevised = questionsRevised; }
}
