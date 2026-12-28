package com.example.calendar2027.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record NoteRequest(
        @Size(max = 100, message = "Workspace key must be at most 100 characters.")
        String workspace,

        @NotBlank(message = "Note content is required.")
        @Size(max = 5000, message = "Note content must be at most 5000 characters.")
        String content
) {
}
