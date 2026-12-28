package com.example.calendar2027;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class Calendar2027Application {

    public static void main(String[] args) {
        applyDatabaseUrlFromEnv();
        SpringApplication.run(Calendar2027Application.class, args);
    }

    /**
     * Converts cloud-style DATABASE_URL (postgres:// or postgresql:// with embedded credentials)
     * into Spring JDBC system properties when not explicitly overridden.
     */
    private static void applyDatabaseUrlFromEnv() {
        String raw = System.getenv("DATABASE_URL");
        if (raw == null || raw.isBlank()) {
            return;
        }
        String trimmed = raw.trim();
        if (trimmed.startsWith("jdbc:")) {
            setIfAbsent("SPRING_DATASOURCE_URL", trimmed);
            return;
        }
        if (trimmed.startsWith("postgres://") || trimmed.startsWith("postgresql://")) {
            URI uri = URI.create(trimmed);
            String host = uri.getHost();
            int port = uri.getPort();
            String path = uri.getRawPath() == null ? "" : uri.getRawPath();
            String query = uri.getRawQuery();

            StringBuilder jdbcUrl = new StringBuilder("jdbc:postgresql://").append(host);
            if (port > 0) {
                jdbcUrl.append(':').append(port);
            }
            jdbcUrl.append(path);
            if (query != null && !query.isBlank()) {
                jdbcUrl.append('?').append(query);
            }
            setIfAbsent("SPRING_DATASOURCE_URL", jdbcUrl.toString());

            String userInfo = uri.getRawUserInfo();
            if (userInfo != null && !userInfo.isBlank()) {
                String[] parts = userInfo.split(":", 2);
                String user = URLDecoder.decode(parts[0], StandardCharsets.UTF_8);
                setIfAbsent("SPRING_DATASOURCE_USERNAME", user);
                if (parts.length == 2) {
                    String pass = URLDecoder.decode(parts[1], StandardCharsets.UTF_8);
                    setIfAbsent("SPRING_DATASOURCE_PASSWORD", pass);
                }
            }
        }
    }

    private static void setIfAbsent(String key, String value) {
        if (System.getProperty(key) == null && System.getenv(key) == null) {
            System.setProperty(key, value);
        }
    }
}
