package com.example.calendar2027.entity;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "holidays")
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
