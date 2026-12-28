package com.example.calendar2027.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.calendar2027.entity.Reminder;

public interface ReminderRepository extends JpaRepository<Reminder, Long> {

    Optional<Reminder> findByWorkspaceKeyAndNoteDate(String workspaceKey, LocalDate noteDate);

    List<Reminder> findByWorkspaceKeyOrderByNoteDateAsc(String workspaceKey);

    List<Reminder> findByNoteDateAndEnabledTrue(LocalDate noteDate);
}
