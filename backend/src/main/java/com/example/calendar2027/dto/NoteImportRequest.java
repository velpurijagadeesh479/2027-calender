package com.example.calendar2027.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

public record NoteImportRequest(
        @Size(max = 100, message = "Workspace key must be at most 100 characters.")
        String workspace,

        @NotEmpty(message = "Import payload must include at least one note.")
        @Size(max = 500, message = "Cannot import more than 500 notes in a single request.")
        @Valid
        List<NoteImportItem> notes
) {
    public record NoteImportItem(
            @NotBlank(message = "Each imported note must include a date (YYYY-MM-DD).")
            String date,

            @NotBlank(message = "Each imported note must include non-blank content.")
            @Size(max = 5000, message = "Note content must be at most 5000 characters.")
            String content
    ) {
    }
}
