package com.company.chatbot.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Entity
@Table(name = "user_google_tokens")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserGoogleToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Link back to the existing User entity
    @OneToOne
    @JoinColumn(name = "user_id", referencedColumnName = "id", nullable = false, unique = true)
    private User user;

    // We only need to store the Refresh Token securely.
    // The Access Token is short-lived and refreshed using this token.
    @Column(name = "refresh_token", length = 512)
    private String refreshToken;

    // Scope string (e.g., "calendar.readonly gmail.readonly")
    @Column(name = "scopes")
    private String scopes;
}