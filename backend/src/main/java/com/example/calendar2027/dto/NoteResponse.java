package com.example.calendar2027.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

import com.example.calendar2027.entity.Note;

public record NoteResponse(
        Long id,
        String workspaceKey,
        LocalDate date,
        String content,
        LocalDateTime updatedAt
) {
    public static NoteResponse from(Note note) {
        return new NoteResponse(
                note.getId(),
                note.getWorkspaceKey(),
                note.getNoteDate(),
                note.getContent(),
                note.getUpdatedAt());
    }
}
