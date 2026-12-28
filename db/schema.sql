-- Calendar 2027 PostgreSQL Schema
-- Run against database: calendar_2027

CREATE TABLE IF NOT EXISTS holidays (
    id           BIGSERIAL    PRIMARY KEY,
    year         INTEGER      NOT NULL CHECK (year BETWEEN 2000 AND 2100),
    holiday_date DATE         NOT NULL,
    title        VARCHAR(200) NOT NULL,
    category     VARCHAR(20)  NOT NULL CHECK (category IN ('national', 'state', 'festival', 'optional')),
    region       VARCHAR(16)  NOT NULL DEFAULT 'IN-AP',
    is_tentative BOOLEAN      NOT NULL DEFAULT FALSE,
    source       VARCHAR(255) NOT NULL,
    CONSTRAINT uq_holidays_region_date_title UNIQUE (region, holiday_date, title)
);

CREATE TABLE IF NOT EXISTS notes (
    id            BIGSERIAL    PRIMARY KEY,
    workspace_key VARCHAR(100) NOT NULL,
    note_date     DATE         NOT NULL,
    content       TEXT         NOT NULL,
    updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_notes_workspace_date UNIQUE (workspace_key, note_date)
);

CREATE INDEX IF NOT EXISTS idx_holidays_year_region ON holidays (year, region);
CREATE INDEX IF NOT EXISTS idx_holidays_category    ON holidays (category);
CREATE INDEX IF NOT EXISTS idx_notes_workspace_date ON notes (workspace_key, note_date);
