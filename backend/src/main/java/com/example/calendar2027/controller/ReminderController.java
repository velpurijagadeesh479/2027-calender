package com.example.calendar2027.controller;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.calendar2027.entity.Holiday;
import com.example.calendar2027.entity.HolidayAlertSubscription;
import com.example.calendar2027.entity.Reminder;
import com.example.calendar2027.exception.ApiException;
import com.example.calendar2027.repository.HolidayAlertSubscriptionRepository;
import com.example.calendar2027.repository.HolidayRepository;
import com.example.calendar2027.repository.ReminderRepository;
import com.example.calendar2027.service.ReminderSchedulerService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/reminders")
public class ReminderController {

    private static final Pattern PHONE_PATTERN = Pattern.compile("^\\+?[0-9][0-9\\s()-]{6,18}$");
    private static final Pattern WORKSPACE_PATTERN = Pattern.compile("^[A-Za-z0-9_-]{1,100}$");

    private final ReminderRepository reminderRepository;
    private final HolidayRepository holidayRepository;
    private final HolidayAlertSubscriptionRepository subscriptionRepository;
    private final ReminderSchedulerService schedulerService;

    public ReminderController(
            ReminderRepository reminderRepository,
            HolidayRepository holidayRepository,
            HolidayAlertSubscriptionRepository subscriptionRepository,
            ReminderSchedulerService schedulerService) {
        this.reminderRepository = reminderRepository;
        this.holidayRepository = holidayRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.schedulerService = schedulerService;
    }

    public record ReminderRequest(
            @NotBlank(message = "Mobile number is required.")
            @Size(max = 24, message = "Mobile number is too long.")
            String phone,

            @NotBlank(message = "Date is required (YYYY-MM-DD).")
            String date,

            @NotBlank(message = "Note content is required.")
            @Size(max = 5000, message = "Note content must be at most 5000 characters.")
            String note,

            String city,
            Double lat,
            Double lon
    ) {
    }

    public record ScheduleReminderRequest(
            @NotBlank(message = "Workspace key is required.")
            @Size(max = 100)
            String workspace,

            @NotBlank(message = "Mobile number is required.")
            @Size(max = 24)
            String phone,

            @NotBlank(message = "Date is required (YYYY-MM-DD).")
            String date,

            @NotBlank(message = "Note content is required.")
            @Size(max = 5000)
            String note,

            String city,
            Double lat,
            Double lon
    ) {
    }

    public record HolidayAlertRequest(
            @NotBlank(message = "Workspace key is required.")
            @Size(max = 100)
            String workspace,

            @NotBlank(message = "Mobile number is required.")
            @Size(max = 24)
            String phone,

            Boolean enabled,
            String city,
            Double lat,
            Double lon
    ) {
    }

    public record HolidayTestRequest(
            @NotBlank(message = "Mobile number is required.")
            @Size(max = 24)
            String phone,

            String city,
            Double lat,
            Double lon
    ) {
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        long publicHolidayCount = holidayRepository.countByYearAndRegionAndCategoryNot(2027, "IN-AP", "optional");
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("smsConfigured", schedulerService.isSmsConfigured());
        res.put("whatsappConfigured", schedulerService.isWhatsappConfigured());
        res.put("autoDeliveryReady", schedulerService.isAnyGatewayConfigured());
        res.put("publicHolidayCount", publicHolidayCount);
        res.put("cron", schedulerService.getReminderCron());
        res.put("timezone", schedulerService.getReminderZone());
        return res;
    }

    @GetMapping
    public Map<String, Object> listReminders(@RequestParam(name = "workspace") String workspace) {
        String ws = validateWorkspace(workspace);
        List<Map<String, Object>> items = reminderRepository.findByWorkspaceKeyOrderByNoteDateAsc(ws)
                .stream()
                .map(this::toMap)
                .toList();

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("workspace", ws);
        res.put("count", items.size());
        res.put("autoDeliveryReady", schedulerService.isAnyGatewayConfigured());
        res.put("reminders", items);
        return res;
    }

    @PostMapping("/schedule")
    @Transactional
    public ResponseEntity<Map<String, Object>> scheduleReminder(@Valid @RequestBody ScheduleReminderRequest request) {
        String ws = validateWorkspace(request.workspace());
        String e164Phone = normalizePhone(request.phone());
        LocalDate targetDate = parseDate(request.date());
        String city = (request.city() == null || request.city().isBlank()) ? "Vijayawada" : request.city().trim();
        double lat = request.lat() != null ? request.lat() : 16.5062;
        double lon = request.lon() != null ? request.lon() : 80.6480;

        LocalDateTime now = LocalDateTime.now();
        Optional<Reminder> existing = reminderRepository.findByWorkspaceKeyAndNoteDate(ws, targetDate);
        Reminder reminder;
        boolean created = existing.isEmpty();

        if (existing.isPresent()) {
            reminder = existing.get();
            reminder.setPhone(e164Phone);
            reminder.setCity(city);
            reminder.setLat(lat);
            reminder.setLon(lon);
            reminder.setContent(request.note().trim());
            reminder.setEnabled(true);
            reminder.setUpdatedAt(now);
            if (!targetDate.equals(reminder.getLastSentDate())) {
                reminder.setLastStatus(schedulerService.isAnyGatewayConfigured() ? "pending" : "awaiting_gateway");
            }
        } else {
            reminder = new Reminder(ws, targetDate, e164Phone, city, lat, lon, request.note().trim(), now);
            reminder.setLastStatus(schedulerService.isAnyGatewayConfigured() ? "pending" : "awaiting_gateway");
        }

        Reminder saved = reminderRepository.saveAndFlush(reminder);

        Map<String, Object> res = toMap(saved);
        res.put("autoDeliveryReady", schedulerService.isAnyGatewayConfigured());
        res.put("schedule", schedulerService.getReminderCron() + " (" + schedulerService.getReminderZone() + ")");
        return ResponseEntity.status(created ? HttpStatus.CREATED : HttpStatus.OK).body(res);
    }

    @DeleteMapping("/{date}")
    @Transactional
    public Map<String, Object> deleteReminder(
            @PathVariable("date") String date,
            @RequestParam(name = "workspace") String workspace) {
        String ws = validateWorkspace(workspace);
        LocalDate targetDate = parseDate(date);
        Optional<Reminder> existing = reminderRepository.findByWorkspaceKeyAndNoteDate(ws, targetDate);
        if (existing.isEmpty()) {
            return Map.of("deleted", false, "workspace", ws, "date", targetDate.toString());
        }
        reminderRepository.delete(existing.get());
        return Map.of("deleted", true, "workspace", ws, "date", targetDate.toString());
    }

    // ----- Automatic Public Holiday WhatsApp Alert Subscriptions -----

    @GetMapping("/holiday-alerts")
    public Map<String, Object> getHolidayAlert(@RequestParam(name = "workspace") String workspace) {
        String ws = validateWorkspace(workspace);
        Optional<HolidayAlertSubscription> sub = subscriptionRepository.findByWorkspaceKey(ws);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("workspace", ws);
        res.put("whatsappConfigured", schedulerService.isWhatsappConfigured());
        res.put("subscribed", sub.isPresent() && sub.get().isEnabled());
        sub.ifPresent(s -> {
            res.put("phone", s.getPhone());
            res.put("city", s.getCity());
            res.put("enabled", s.isEnabled());
            res.put("lastHolidaySentDate", s.getLastHolidaySentDate() == null ? null : s.getLastHolidaySentDate().toString());
            res.put("lastStatus", s.getLastStatus());
            res.put("lastError", s.getLastError());
        });
        return res;
    }

    @PostMapping("/holiday-alerts")
    @Transactional
    public ResponseEntity<Map<String, Object>> saveHolidayAlert(@Valid @RequestBody HolidayAlertRequest request) {
        String ws = validateWorkspace(request.workspace());
        String e164Phone = normalizePhone(request.phone());
        boolean enabled = request.enabled() == null || request.enabled();
        String city = (request.city() == null || request.city().isBlank()) ? "Vijayawada" : request.city().trim();
        double lat = request.lat() != null ? request.lat() : 16.5062;
        double lon = request.lon() != null ? request.lon() : 80.6480;

        LocalDateTime now = LocalDateTime.now();
        Optional<HolidayAlertSubscription> existing = subscriptionRepository.findByWorkspaceKey(ws);
        HolidayAlertSubscription sub;
        boolean created = existing.isEmpty();

        if (existing.isPresent()) {
            sub = existing.get();
            sub.setPhone(e164Phone);
            sub.setCity(city);
            sub.setLat(lat);
            sub.setLon(lon);
            sub.setEnabled(enabled);
            sub.setLastStatus(enabled
                    ? (schedulerService.isWhatsappConfigured() ? "pending" : "awaiting_whatsapp_gateway")
                    : "paused");
            sub.setUpdatedAt(now);
        } else {
            sub = new HolidayAlertSubscription(ws, e164Phone, city, lat, lon, enabled, now);
            sub.setLastStatus(enabled
                    ? (schedulerService.isWhatsappConfigured() ? "pending" : "awaiting_whatsapp_gateway")
                    : "paused");
        }

        HolidayAlertSubscription saved = subscriptionRepository.saveAndFlush(sub);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("workspace", saved.getWorkspaceKey());
        res.put("phone", saved.getPhone());
        res.put("city", saved.getCity());
        res.put("enabled", saved.isEnabled());
        res.put("lastStatus", saved.getLastStatus());
        res.put("whatsappConfigured", schedulerService.isWhatsappConfigured());
        res.put("schedule", schedulerService.getReminderCron() + " (" + schedulerService.getReminderZone() + ")");
        return ResponseEntity.status(created ? HttpStatus.CREATED : HttpStatus.OK).body(res);
    }

    @PostMapping("/holiday-alerts/test")
    public ResponseEntity<Map<String, Object>> testHolidayWhatsapp(@Valid @RequestBody HolidayTestRequest request) {
        String e164Phone = normalizePhone(request.phone());
        String digits = e164Phone.replaceAll("[^0-9]", "");
        String city = (request.city() == null || request.city().isBlank()) ? "Vijayawada" : request.city().trim();
        double lat = request.lat() != null ? request.lat() : 16.5062;
        double lon = request.lon() != null ? request.lon() : 80.6480;

        LocalDate today = LocalDate.now(ZoneId.of(schedulerService.getReminderZone()));
        Holiday next = holidayRepository
                .findFirstByHolidayDateGreaterThanEqualAndCategoryNotOrderByHolidayDateAscTitleAsc(today, "optional")
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No upcoming public holiday found."));

        String weather = schedulerService.fetchWeatherSummary(next.getHolidayDate(), city, lat, lon);
        String message = schedulerService.composePublicHolidayMessage(
                next.getHolidayDate(),
                next.getTitle() + " (" + next.getCategory() + ")",
                city,
                weather);

        String encoded = URLEncoder.encode(message, StandardCharsets.UTF_8).replace("+", "%20");
        String whatsappUrl = "https://wa.me/" + digits + "?text=" + encoded;

        boolean delivered = false;
        String status = "ready_for_manual_send";
        String providerNote = "Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_WHATSAPP_FROM for automatic WhatsApp alerts.";

        if (schedulerService.isWhatsappConfigured()) {
            try {
                schedulerService.sendTwilioMessage(
                        schedulerService.getWhatsappSender(),
                        schedulerService.formatWhatsappDestination(e164Phone),
                        message);
                delivered = true;
                status = "sent_whatsapp";
                providerNote = "Test WhatsApp holiday alert sent to " + e164Phone;
            } catch (Exception ex) {
                status = "twilio_failed";
                providerNote = "WhatsApp delivery failed: " + ex.getMessage();
            }
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("delivered", delivered);
        res.put("status", status);
        res.put("providerNote", providerNote);
        res.put("holidayDate", next.getHolidayDate().toString());
        res.put("holidayTitle", next.getTitle());
        res.put("message", message);
        res.put("whatsappUrl", whatsappUrl);
        return ResponseEntity.ok(res);
    }

    @PostMapping("/run-now")
    public Map<String, Object> runNow(
            @RequestParam(name = "date", required = false) String date) {
        LocalDate targetDate = (date == null || date.isBlank())
                ? LocalDate.now(ZoneId.of(schedulerService.getReminderZone()))
                : parseDate(date);
        return schedulerService.dispatchAllForDate(targetDate);
    }

    @PostMapping("/send")
    public ResponseEntity<Map<String, Object>> sendReminder(@Valid @RequestBody ReminderRequest request) {
        String e164Phone = normalizePhone(request.phone());
        String digits = e164Phone.replaceAll("[^0-9]", "");
        LocalDate targetDate = parseDate(request.date());
        String city = (request.city() == null || request.city().isBlank()) ? "Vijayawada" : request.city().trim();
        double lat = request.lat() != null ? request.lat() : 16.5062;
        double lon = request.lon() != null ? request.lon() : 80.6480;

        String weatherSummary = schedulerService.fetchWeatherSummary(targetDate, city, lat, lon);
        String message = schedulerService.composeMessage(targetDate, request.note(), city, weatherSummary);

        String encodedMsg = URLEncoder.encode(message, StandardCharsets.UTF_8).replace("+", "%20");
        String whatsappUrl = "https://wa.me/" + digits + "?text=" + encodedMsg;
        String smsUrl = "sms:" + e164Phone + "?body=" + encodedMsg;

        boolean delivered = false;
        String deliveryStatus = "ready_for_manual_send";
        String providerNote = "Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER (or TWILIO_WHATSAPP_FROM) to enable automatic delivery.";

        if (schedulerService.isAnyGatewayConfigured()) {
            try {
                schedulerService.sendTwilioMessage(
                        schedulerService.getActiveNoteSender(),
                        schedulerService.formatNoteDestination(e164Phone),
                        message);
                delivered = true;
                deliveryStatus = schedulerService.isSmsConfigured() ? "sent_via_sms" : "sent_via_whatsapp";
                providerNote = "Message sent automatically to " + e164Phone;
            } catch (Exception ex) {
                deliveryStatus = "twilio_failed";
                providerNote = "Automated delivery failed: " + ex.getMessage();
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("delivered", delivered);
        result.put("status", deliveryStatus);
        result.put("providerNote", providerNote);
        result.put("date", targetDate.toString());
        result.put("phone", e164Phone);
        result.put("city", city);
        result.put("weatherSummary", weatherSummary);
        result.put("message", message);
        result.put("whatsappUrl", whatsappUrl);
        result.put("smsUrl", smsUrl);
        return ResponseEntity.ok(result);
    }

    private Map<String, Object> toMap(Reminder r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("workspace", r.getWorkspaceKey());
        m.put("date", r.getNoteDate().toString());
        m.put("phone", r.getPhone());
        m.put("city", r.getCity());
        m.put("content", r.getContent());
        m.put("enabled", r.isEnabled());
        m.put("lastSentDate", r.getLastSentDate() == null ? null : r.getLastSentDate().toString());
        m.put("lastStatus", r.getLastStatus());
        m.put("lastError", r.getLastError());
        m.put("updatedAt", r.getUpdatedAt() == null ? null : r.getUpdatedAt().toString());
        return m;
    }

    private String normalizePhone(String raw) {
        String trimmed = raw == null ? "" : raw.trim();
        if (!PHONE_PATTERN.matcher(trimmed).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Enter a valid mobile number (e.g. +919876543210).");
        }
        String digits = trimmed.replaceAll("[^0-9]", "");
        return "+" + digits;
    }

    private String validateWorkspace(String raw) {
        String ws = raw == null ? "" : raw.trim();
        if (!WORKSPACE_PATTERN.matcher(ws).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid workspace key.");
        }
        return ws;
    }

    private LocalDate parseDate(String raw) {
        try {
            return LocalDate.parse(raw.trim());
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid date. Expected YYYY-MM-DD.");
        }
    }
}
