package com.example.calendar2027.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
        name = "holiday_alert_subscriptions",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_holiday_alert_workspace",
                columnNames = {"workspace_key"})
)
public class HolidayAlertSubscription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "workspace_key", nullable = false, length = 100)
    private String workspaceKey;

    @Column(nullable = false, length = 24)
    private String phone;

    @Column(nullable = false, length = 80)
    private String city;

    @Column(nullable = false)
    private double lat;

    @Column(nullable = false)
    private double lon;

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(name = "last_holiday_sent_date")
    private LocalDate lastHolidaySentDate;

    @Column(name = "last_status", nullable = false, length = 40)
    private String lastStatus = "pending";

    @Column(name = "last_error", length = 255)
    private String lastError;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public HolidayAlertSubscription() {
    }

    public HolidayAlertSubscription(
            String workspaceKey,
            String phone,
            String city,
            double lat,
            double lon,
            boolean enabled,
            LocalDateTime updatedAt) {
        this.workspaceKey = workspaceKey;
        this.phone = phone;
        this.city = city;
        this.lat = lat;
        this.lon = lon;
        this.enabled = enabled;
        this.lastStatus = enabled ? "pending" : "paused";
        this.updatedAt = updatedAt;
    }

    public Long getId() { return id; }
    public String getWorkspaceKey() { return workspaceKey; }
    public String getPhone() { return phone; }
    public String getCity() { return city; }
    public double getLat() { return lat; }
    public double getLon() { return lon; }
    public boolean isEnabled() { return enabled; }
    public LocalDate getLastHolidaySentDate() { return lastHolidaySentDate; }
    public String getLastStatus() { return lastStatus; }
    public String getLastError() { return lastError; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    public void setPhone(String phone) { this.phone = phone; }
    public void setCity(String city) { this.city = city; }
    public void setLat(double lat) { this.lat = lat; }
    public void setLon(double lon) { this.lon = lon; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public void setLastHolidaySentDate(LocalDate lastHolidaySentDate) { this.lastHolidaySentDate = lastHolidaySentDate; }
    public void setLastStatus(String lastStatus) { this.lastStatus = lastStatus; }
    public void setLastError(String lastError) { this.lastError = lastError; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
