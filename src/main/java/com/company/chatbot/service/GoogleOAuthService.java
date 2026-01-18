package com.company.chatbot.service;

import com.company.chatbot.entity.User;
import com.company.chatbot.entity.UserGoogleToken;
import com.company.chatbot.repository.UserRepository;
import com.company.chatbot.repository.UserGoogleTokenRepository;
import com.google.api.client.auth.oauth2.TokenResponse;
import com.google.api.client.googleapis.auth.oauth2.GoogleAuthorizationCodeFlow;
import com.google.api.client.googleapis.auth.oauth2.GoogleClientSecrets;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.annotation.PostConstruct; // Ensure this import is present
import java.io.IOException;
import java.util.Arrays;
import java.util.Collection;

@Service
public class GoogleOAuthService {

    // --- Configuration Injected via @Value ---
    @Value("${google.oauth.client-id}")
    private String clientId;

    @Value("${google.oauth.client-secret}")
    private String clientSecret;

    @Value("${google.oauth.redirect-uri}")
    private String redirectUri;

    // --- Dependencies Injected via Constructor ---
    private final UserRepository userRepository;
    private final UserGoogleTokenRepository tokenRepository;

    // --- Google Flow Object ---
    private GoogleAuthorizationCodeFlow flow;

    // --- Scopes ---
    private static final Collection<String> SCOPES = Arrays.asList(
            // Read-only Calendar and Email access for Critical Digest
            "https://www.googleapis.com/auth/calendar.events.readonly",
            "https://www.googleapis.com/auth/gmail.readonly",
            "profile" // Basic profile read access
    );

    // Constructor: Only handles injection of JPA repositories
    public GoogleOAuthService(UserRepository userRepository, UserGoogleTokenRepository tokenRepository) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
    }

    /**
     * Initializes the GoogleAuthorizationCodeFlow.
     * @PostConstruct ensures this runs AFTER @Value fields (clientId, etc.) are set.
     */
    @PostConstruct
    public void initializeFlow() throws IOException {
        // Prepare client secrets object using injected @Value properties
        GoogleClientSecrets.Details details = new GoogleClientSecrets.Details();
        details.setClientId(clientId);
        details.setClientSecret(clientSecret);

        GoogleClientSecrets clientSecrets = new GoogleClientSecrets().setInstalled(details);

        // Build the flow that manages the OAuth handshake
        this.flow = new GoogleAuthorizationCodeFlow.Builder(
                new NetHttpTransport(),
                GsonFactory.getDefaultInstance(),
                clientSecrets,
                SCOPES
        )
                .setAccessType("offline") // Request the Refresh Token
                .setApprovalPrompt("force") // Ensure Refresh Token is granted on first sign-in
                .build();
    }

    /**
     * Generates the URL the user clicks to start the sign-in process.
     */
    public String getAuthorizationUrl(Long userId) {
        if (flow == null) {
            throw new IllegalStateException("Google OAuth flow not initialized. Check configuration.");
        }
        return flow.newAuthorizationUrl()
                .setRedirectUri(redirectUri)
                .setState(String.valueOf(userId)) // Use state to pass the userId securely
                .build();
    }

    /**
     * Exchanges the code from Google for the Access and Refresh Tokens, and saves the Refresh Token.
     */
    @Transactional
    public void exchangeCodeForToken(String code, Long userId) throws IOException {
        TokenResponse response = flow.newTokenRequest(code)
                .setRedirectUri(redirectUri)
                .execute();

        // The Refresh Token is null on subsequent calls if already granted, but we rely on the first one.
        String refreshToken = response.getRefreshToken();
        if (refreshToken == null) {
            // In a real application, you would load the existing token here.
            // For this project, we throw an exception to ensure the user knows to use the same account.
            // If this occurs on the *first* login with "force" prompt, something is wrong.
            throw new IOException("Failed to obtain Refresh Token. User may have already granted/revoked access.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found for ID: " + userId));

        // Save or update the Refresh Token
        UserGoogleToken tokenEntity = tokenRepository.findByUserId(userId)
                .orElseGet(() -> new UserGoogleToken());

        tokenEntity.setUser(user);
        tokenEntity.setRefreshToken(refreshToken);
        tokenEntity.setScopes(String.join(" ", SCOPES));

        tokenRepository.save(tokenEntity);
    }
}