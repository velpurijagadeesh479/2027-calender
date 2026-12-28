package com.example.calendar2027.entity;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
        name = "holidays",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_holidays_region_date_title",
                columnNames = {"region", "holiday_date", "title"})
)
public class Holiday {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Integer year;

    @Column(name = "holiday_date", nullable = false)
    private LocalDate holidayDate;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 20)
    private String category;

    @Column(nullable = false, length = 16)
    private String region;

    @Column(name = "is_tentative", nullable = false)
    private boolean tentative;

    @Column(nullable = false, length = 255)
    private String source;

    public Holiday() {
    }

    public Holiday(
            Integer year,
            LocalDate holidayDate,
            String title,
            String category,
            String region,
            boolean tentative,
            String source) {
        this.year = year;
        this.holidayDate = holidayDate;
        this.title = title;
        this.category = category;
        this.region = region;
        this.tentative = tentative;
        this.source = source;
    }

    public Long getId() {
        return id;
    }

    public Integer getYear() {
        return year;
    }

    public LocalDate getHolidayDate() {
        return holidayDate;
    }

    public String getTitle() {
        return title;
    }

    public String getCategory() {
        return category;
    }

    public String getRegion() {
        return region;
    }

    public boolean isTentative() {
        return tentative;
    }

    public String getSource() {
        return source;
    }
}
