package com.example.calendar2027.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.calendar2027.entity.Note;

public interface NoteRepository extends JpaRepository<Note, Long> {

    List<Note> findByWorkspaceKeyOrderByNoteDateAsc(String workspaceKey);

    List<Note> findByWorkspaceKeyAndNoteDateBetweenOrderByNoteDateAsc(
            String workspaceKey, LocalDate startDate, LocalDate endDate);

    Optional<Note> findByWorkspaceKeyAndNoteDate(String workspaceKey, LocalDate noteDate);
}
