package com.example.calendar2027.controller;

import java.sql.Date;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.calendar2027.dto.NoteImportRequest;
import com.example.calendar2027.dto.NoteRequest;
import com.example.calendar2027.dto.NoteResponse;
import com.example.calendar2027.entity.Note;
import com.example.calendar2027.exception.ApiException;
import com.example.calendar2027.repository.NoteRepository;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/notes")
public class NoteController {

    private static final Pattern WORKSPACE_PATTERN = Pattern.compile("^[A-Za-z0-9_-]{1,100}$");
    private static final DateTimeFormatter STRICT_DATE =
            DateTimeFormatter.ofPattern("uuuu-MM-dd").withResolverStyle(ResolverStyle.STRICT);
    private static final DateTimeFormatter STRICT_MONTH =
            DateTimeFormatter.ofPattern("uuuu-MM").withResolverStyle(ResolverStyle.STRICT);

    private static final String UPSERT_SQL = """
            INSERT INTO notes (workspace_key, note_date, content, updated_at)
            VALUES (?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT (workspace_key, note_date)
            DO UPDATE SET content = EXCLUDED.content, updated_at = CURRENT_TIMESTAMP
            RETURNING id, workspace_key, note_date, content, updated_at
            """;

    private final NoteRepository noteRepository;
    private final JdbcTemplate jdbcTemplate;

    public NoteController(NoteRepository noteRepository, JdbcTemplate jdbcTemplate) {
        this.noteRepository = noteRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public Map<String, Object> getNotes(
            @RequestParam(name = "workspace") String workspace,
            @RequestParam(name = "month", required = false) String month) {

        String ws = validateWorkspace(workspace);
        List<Note> notes;

        if (month != null && !month.isBlank()) {
            YearMonth ym = parseMonth(month);
            notes = noteRepository.findByWorkspaceKeyAndNoteDateBetweenOrderByNoteDateAsc(
                    ws, ym.atDay(1), ym.atEndOfMonth());
        } else {
            notes = noteRepository.findByWorkspaceKeyOrderByNoteDateAsc(ws);
        }

        List<NoteResponse> items = notes.stream().map(NoteResponse::from).toList();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("workspace", ws);
        response.put("month", (month == null || month.isBlank()) ? null : month.trim());
        response.put("count", items.size());
        response.put("notes", items);
        return response;
    }

    @PutMapping("/{date}")
    @Transactional
    public ResponseEntity<NoteResponse> upsertNote(
            @PathVariable("date") String date,
            @RequestParam(name = "workspace", required = false) String workspaceParam,
            @Valid @RequestBody NoteRequest request) {

        LocalDate noteDate = parseDate(date);
        String ws = resolveWorkspace(workspaceParam, request.workspace());
        String content = request.content().trim();
        if (content.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Note content cannot be empty.");
        }

        boolean existed = noteRepository.findByWorkspaceKeyAndNoteDate(ws, noteDate).isPresent();
        NoteResponse saved = executeUpsert(ws, noteDate, content);

        HttpStatus status = existed ? HttpStatus.OK : HttpStatus.CREATED;
        return ResponseEntity.status(status).body(saved);
    }

    @DeleteMapping("/{date}")
    @Transactional
    public Map<String, Object> deleteNote(
            @PathVariable("date") String date,
            @RequestParam(name = "workspace") String workspace) {

        LocalDate noteDate = parseDate(date);
        String ws = validateWorkspace(workspace);

        int deleted = jdbcTemplate.update(
                "DELETE FROM notes WHERE workspace_key = ? AND note_date = ?",
                ws, Date.valueOf(noteDate));

        if (deleted == 0) {
            throw new ApiException(
                    HttpStatus.NOT_FOUND,
                    "No note found for workspace '" + ws + "' on " + noteDate + ".");
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("deleted", true);
        response.put("workspace", ws);
        response.put("date", noteDate.toString());
        return response;
    }

    @PostMapping("/import")
    @Transactional
    public ResponseEntity<Map<String, Object>> importNotes(
            @RequestParam(name = "workspace", required = false) String workspaceParam,
            @Valid @RequestBody NoteImportRequest request) {

        String ws = resolveWorkspace(workspaceParam, request.workspace());

        // Validate every entry before modifying any rows
        Map<LocalDate, String> validated = new LinkedHashMap<>();
        for (NoteImportRequest.NoteImportItem item : request.notes()) {
            LocalDate noteDate = parseDate(item.date());
            String content = item.content().trim();
            if (content.isEmpty()) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "Imported note content cannot be empty for date " + noteDate + ".");
            }
            validated.put(noteDate, content);
        }

        List<NoteResponse> savedNotes = new ArrayList<>(validated.size());
        for (Map.Entry<LocalDate, String> entry : validated.entrySet()) {
            savedNotes.add(executeUpsert(ws, entry.getKey(), entry.getValue()));
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("workspace", ws);
        response.put("importedCount", savedNotes.size());
        response.put("notes", savedNotes);
        return ResponseEntity.status(HttpStatus.OK).body(response);
    }

    private NoteResponse executeUpsert(String workspaceKey, LocalDate noteDate, String content) {
        return jdbcTemplate.queryForObject(
                UPSERT_SQL,
                (rs, rowNum) -> {
                    Timestamp ts = rs.getTimestamp("updated_at");
                    return new NoteResponse(
                            rs.getLong("id"),
                            rs.getString("workspace_key"),
                            rs.getDate("note_date").toLocalDate(),
                            rs.getString("content"),
                            ts == null ? null : ts.toLocalDateTime());
                },
                workspaceKey,
                Date.valueOf(noteDate),
                content);
    }

    private String resolveWorkspace(String queryWorkspace, String bodyWorkspace) {
        String candidate = (queryWorkspace != null && !queryWorkspace.isBlank())
                ? queryWorkspace
                : bodyWorkspace;
        if (candidate == null || candidate.isBlank()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Workspace key is required (via ?workspace=... or JSON body).");
        }
        return validateWorkspace(candidate);
    }

    private String validateWorkspace(String raw) {
        String ws = raw == null ? "" : raw.trim();
        if (!WORKSPACE_PATTERN.matcher(ws).matches()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid workspace key. Use 1-100 characters: letters, numbers, '-' or '_'.");
        }
        return ws;
    }

    private LocalDate parseDate(String raw) {
        try {
            return LocalDate.parse(raw.trim(), STRICT_DATE);
        } catch (DateTimeParseException | NullPointerException ex) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid date '" + raw + "'. Expected a valid YYYY-MM-DD date.");
        }
    }

    private YearMonth parseMonth(String raw) {
        try {
            return YearMonth.parse(raw.trim(), STRICT_MONTH);
        } catch (DateTimeParseException | NullPointerException ex) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid month '" + raw + "'. Expected a valid YYYY-MM month.");
        }
    }
}
