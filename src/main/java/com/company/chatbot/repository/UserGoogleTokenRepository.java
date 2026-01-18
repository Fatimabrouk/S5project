package com.company.chatbot.repository;

import com.company.chatbot.entity.UserGoogleToken;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface UserGoogleTokenRepository extends JpaRepository<UserGoogleToken, Long> {
    Optional<UserGoogleToken> findByUserId(Long userId);
}