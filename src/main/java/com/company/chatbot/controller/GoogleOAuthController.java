package com.company.chatbot.controller;

import com.company.chatbot.service.GoogleDataService;
import com.company.chatbot.service.GoogleOAuthService;
import com.company.chatbot.repository.UserGoogleTokenRepository; // <-- ADD THIS IMPORT
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.io.IOException;

@RestController
@RequestMapping("/api/google")
public class GoogleOAuthController {

    private final GoogleOAuthService oauthService;
    private final GoogleDataService dataService;
    private final UserGoogleTokenRepository tokenRepository; // <-- ADD THIS FIELD

    // Redirect URL for the React frontend after successful token storage
    private static final String FRONTEND_DASHBOARD = "http://localhost:3000/dashboard";

    @Autowired
    public GoogleOAuthController(
            GoogleOAuthService oauthService,
            GoogleDataService dataService,
            UserGoogleTokenRepository tokenRepository // <-- INJECT THE REPOSITORY HERE
    ) {
        this.oauthService = oauthService;
        this.dataService = dataService;
        this.tokenRepository = tokenRepository; // <-- ASSIGN THE REPOSITORY HERE
    }

    /**
     * Step 1: Frontend calls this to get the Google auth URL.
     */
    @GetMapping("/auth-url")
    public ResponseEntity<String> getAuthorizationUrl(@RequestParam Long userId) throws IOException {
        String url = oauthService.getAuthorizationUrl(userId);
        return ResponseEntity.ok(url);
    }

    /**
     * Step 2: Google redirects here after the user grants consent.
     */
    @GetMapping("/oauth2callback")
    public ResponseEntity<Void> handleOAuthCallback(@RequestParam String code, @RequestParam("state") Long userId) {
        try {
            // Exchanges the Authorization Code for an Access Token and Refresh Token
            oauthService.exchangeCodeForToken(code, userId);

            // Redirect back to the React dashboard after success
            HttpHeaders headers = new HttpHeaders();
            headers.add("Location", FRONTEND_DASHBOARD + "?google_auth=success");
            return new ResponseEntity<>(headers, HttpStatus.FOUND);

        } catch (IOException e) {
            // Handle error (e.g., redirect to an error page)
            HttpHeaders headers = new HttpHeaders();
            headers.add("Location", FRONTEND_DASHBOARD + "?google_auth=error&message=" + e.getMessage());
            return new ResponseEntity<>(headers, HttpStatus.FOUND);
        }
    }

    /**
     * Endpoint for the React frontend to fetch the Critical Digest.
     */
    @GetMapping("/critical-digest")
    public ResponseEntity<GoogleDataService.CriticalDigest> getCriticalDigest(@RequestParam Long userId) {
        // Now tokenRepository is resolved and available
        if (!tokenRepository.findByUserId(userId).isPresent()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build(); // Tokens not connected
        }
        try {
            GoogleDataService.CriticalDigest digest = dataService.getCriticalDigest(userId);
            return ResponseEntity.ok(digest);
        } catch (IOException e) {
            // Handle token expiration/revocation (e.g., force user to reconnect)
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }
}