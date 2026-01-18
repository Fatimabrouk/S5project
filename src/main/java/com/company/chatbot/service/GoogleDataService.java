package com.company.chatbot.service;

import com.company.chatbot.entity.UserGoogleToken;
import com.company.chatbot.repository.UserGoogleTokenRepository;
import com.google.api.client.auth.oauth2.Credential;
import com.google.api.client.googleapis.auth.oauth2.GoogleCredential;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.google.api.services.calendar.Calendar;
import com.google.api.services.calendar.model.Event;
import com.google.api.services.calendar.model.Events;
import com.google.api.services.gmail.Gmail;
import com.google.api.services.gmail.model.Message;
import com.google.api.services.gmail.model.MessagePartHeader;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import com.company.chatbot.service.EventService;
import java.time.Instant;
import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Slf4j

public class GoogleDataService {

    private final UserGoogleTokenRepository tokenRepository;

    @Value("${google.oauth.client-id}")
    private String clientId;
    @Value("${google.oauth.client-secret}")
    private String clientSecret;

    private final EventService eventService;

    public GoogleDataService(UserGoogleTokenRepository tokenRepository, EventService eventService) {
    this.tokenRepository = tokenRepository;
    this.eventService = eventService;
}

    // --- ENHANCED DATA STRUCTURES FOR SENIOR EMPLOYEES ---

    public record SimpleMeeting(
        String title,
        String time,
        String meetLink,
        String calendarLink,
        String description,
        String mentorTip,
        boolean startingSoon
    ) {}

    public record SimpleEmail(
        String subject,
        String sender,
        String date,
        String viewLink,
        String replyLink,
        String mentorTip,
        boolean isUrgent
    ) {}

    public record CriticalDigest(
        List<SimpleMeeting> meetings,
        List<SimpleEmail> emails,
        List<SimpleEvent> events,
        String mentorGeneralAdvice
    ) {}
    public record SimpleEvent(
            String title,
            String startTime,
            String endTime,
            String description,
            String location,
            String calendarLink,
            String eventId,
            boolean isAllDay
    ) {}

    private Credential getCredential(Long userId) {
        UserGoogleToken tokenEntity = tokenRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Credentials not found for user: " + userId));
        
        // Refresh the token if needed
        return new GoogleCredential.Builder()
                .setTransport(new NetHttpTransport())
                .setJsonFactory(GsonFactory.getDefaultInstance())
                .setClientSecrets(clientId, clientSecret)
                .build()
                .setRefreshToken(tokenEntity.getRefreshToken());
    }

    public CriticalDigest getCriticalDigest(Long userId) throws IOException {
    Credential credential = getCredential(userId);

    Calendar calendarService = new Calendar.Builder(
            credential.getTransport(), 
            GsonFactory.getDefaultInstance(), 
            credential
        )
            .setApplicationName("MentorApp-Senior")
            .build();
    
    List<SimpleMeeting> meetings = fetchMeetings(calendarService);
    
    // ✅ Fetch local events instead of Google Calendar events
    List<SimpleEvent> events = fetchLocalEvents(userId);

    Gmail gmailService = new Gmail.Builder(
            credential.getTransport(), 
            GsonFactory.getDefaultInstance(), 
            credential
        )
            .setApplicationName("MentorApp-Senior")
            .build();
    
    List<SimpleEmail> emails = fetchEmails(gmailService);

    String advice = generateDailyAdvice(meetings, emails);

    return new CriticalDigest(meetings, emails, events, advice);
}

// Add this new method
private List<SimpleEvent> fetchLocalEvents(Long userId) {
    try {
        List<com.company.chatbot.entity.UserEvent> localEvents = 
            eventService.getUpcomingEvents(userId, 7); // Next 7 days
        
        return localEvents.stream()
            .map(event -> new SimpleEvent(
                event.getTitle(),
                formatDateTime(event.getStartTime()),
                formatDateTime(event.getEndTime()),
                event.getDescription() != null ? event.getDescription() : "",
                event.getLocation() != null ? event.getLocation() : "",
                "#", // No external calendar link
                event.getId().toString(),
                event.getIsAllDay()
            ))
            .collect(java.util.stream.Collectors.toList());
    } catch (Exception e) {
        System.err.println("Error fetching local events: " + e.getMessage());
        return new ArrayList<>();
    }
}

// Add this helper method
private String formatDateTime(LocalDateTime dateTime) {
    if (dateTime == null) return "";
    SimpleDateFormat sdf = new SimpleDateFormat("MMM dd, HH:mm");
    return sdf.format(java.sql.Timestamp.valueOf(dateTime));
}

    private List<SimpleMeeting> fetchMeetings(Calendar service) throws IOException {
        long now = System.currentTimeMillis();
        long twoHoursLater = now + (8 * 60 * 60 * 1000); // Next 2 hours
        
        Events events = service.events().list("primary")
                .setTimeMin(new com.google.api.client.util.DateTime(now))
                .setTimeMax(new com.google.api.client.util.DateTime(twoHoursLater))
                .setMaxResults(5) // Limit to 5 most relevant
                .setSingleEvents(true)
                .setOrderBy("startTime")
                .execute();

        List<SimpleMeeting> result = new ArrayList<>();
        
        for (Event event : events.getItems()) {
            String meetLink = event.getHangoutLink(); // Lien Google Meet
            String calendarLink = event.getHtmlLink(); // Lien vers l'événement dans Google Calendar
            
            // Extraire la description ou utiliser une valeur par défaut
            String description = event.getDescription() != null ? 
                event.getDescription().length() > 100 ? 
                    event.getDescription().substring(0, 100) + "..." : 
                    event.getDescription() 
                : "Aucune description fournie";
            
            // Formater l'heure de manière lisible
            String time = formatDateTime(event.getStart().getDateTime());
            
            // Générer un conseil adapté
            String tip = generateMeetingTip(event, meetLink);
            
            // Vérifier si la réunion commence bientôt (dans les 30 minutes)
            long startTime = event.getStart().getDateTime().getValue();
            boolean startingSoon = (startTime - now) < (30 * 60 * 1000);
            
            result.add(new SimpleMeeting(
                event.getSummary() != null ? event.getSummary() : "Réunion sans titre",
                time,
                meetLink,
                calendarLink,
                description,
                tip,
                startingSoon
            ));
        }
        
        return result;
    }

    private List<SimpleEvent> fetchEvents(Calendar service) throws IOException {
        long now = System.currentTimeMillis();
        long oneWeekLater = now + (7 * 24 * 60 * 60 * 1000); // Next 7 days

        Events events = service.events().list("primary")
                .setTimeMin(new com.google.api.client.util.DateTime(now))
                .setTimeMax(new com.google.api.client.util.DateTime(oneWeekLater))
                .setMaxResults(10)
                .setSingleEvents(true)
                .setOrderBy("startTime")
                .execute();

        List<SimpleEvent> result = new ArrayList<>();

        for (Event event : events.getItems()) {
            // Skip if it's a Google Meet (we already show those in meetings)
            String meetLink = event.getHangoutLink();
            if (meetLink != null && !meetLink.isEmpty()) {
                continue; // Skip meetings with Google Meet links
            }

            String calendarLink = event.getHtmlLink();
            String description = event.getDescription() != null ?
                    event.getDescription().length() > 200 ?
                            event.getDescription().substring(0, 200) + "..." :
                            event.getDescription()
                    : "No description";

            String location = event.getLocation() != null ? event.getLocation() : "No location specified";

            // Check if it's an all-day event
            boolean isAllDay = event.getStart().getDate() != null;

            String startTime;
            String endTime;

            if (isAllDay) {
                startTime = formatDate(event.getStart().getDate());
                endTime = formatDate(event.getEnd().getDate());
            } else {
                startTime = formatDateTime(event.getStart().getDateTime());
                endTime = formatDateTime(event.getEnd().getDateTime());
            }

            result.add(new SimpleEvent(
                    event.getSummary() != null ? event.getSummary() : "Untitled Event",
                    startTime,
                    endTime,
                    description,
                    location,
                    calendarLink,
                    event.getId(),
                    isAllDay
            ));
        }

        return result;
    }

    private String formatDate(com.google.api.client.util.DateTime date) {
        try {
            Date d = new Date(date.getValue());
            SimpleDateFormat sdf = new SimpleDateFormat("MMM dd, yyyy");
            return sdf.format(d);
        } catch (Exception e) {
            return "Date unknown";
        }
    }

    private List<SimpleEmail> fetchEmails(Gmail service) throws IOException {
        // Rechercher: emails non lus OU importants OU de managers/direction
        String query = "is:unread OR label:important OR from:manager OR from:directeur OR from:rh";
        
        List<Message> messages = service.users().messages().list("me")
                .setQ(query)
                .setMaxResults(5L) // Limiter à 5 emails les plus pertinents
                .execute()
                .getMessages();
        
        List<SimpleEmail> result = new ArrayList<>();
        
        if (messages != null) {
            for (Message m : messages) {
                // Récupérer uniquement les métadonnées pour plus de rapidité
                Message details = service.users().messages().get("me", m.getId())
                        .setFormat("metadata")
                        .setMetadataHeaders(Arrays.asList("Subject", "From", "Date", "To"))
                        .execute();
                
                // Extraire les en-têtes dans une Map pour un accès facile
                Map<String, String> headers = details.getPayload().getHeaders().stream()
                        .collect(Collectors.toMap(
                            h -> h.getName().toLowerCase(),
                            MessagePartHeader::getValue,
                            (existing, replacement) -> existing
                        ));
                
                String subject = headers.getOrDefault("subject", "Sans sujet");
                String from = headers.getOrDefault("from", "Expéditeur inconnu");
                String date = formatEmailDate(headers.getOrDefault("date", ""));
                String to = headers.getOrDefault("to", "");
                
                // Créer des liens d'action directs
                String gmailLink = "https://mail.google.com/mail/u/0/#inbox/" + m.getId();
                
                // Lien de réponse pré-rempli
                String replyLink = "https://mail.google.com/mail/u/0/?view=cm&fs=1&tf=1&to=" + 
                        URLEncoder.encode(extractEmail(from), StandardCharsets.UTF_8) + 
                        "&su=" + URLEncoder.encode("Re: " + subject, StandardCharsets.UTF_8);
                
                // Générer un conseil intelligent basé sur l'expéditeur et le sujet
                String tip = generateEmailTip(from, subject);
                
                // Déterminer si c'est urgent
                boolean isUrgent = isUrgentEmail(from, subject);
                
                result.add(new SimpleEmail(
                    subject.length() > 60 ? subject.substring(0, 60) + "..." : subject,
                    from.length() > 40 ? from.substring(0, 40) + "..." : from,
                    date,
                    gmailLink,
                    replyLink,
                    tip,
                    isUrgent
                ));
            }
        }
        return result;
    }

    // --- HELPER METHODS ---

    private String formatDateTime(com.google.api.client.util.DateTime dateTime) {
        try {
            Date date = new Date(dateTime.getValue());
            SimpleDateFormat sdf = new SimpleDateFormat("HH:mm");
            return sdf.format(date);
        } catch (Exception e) {
            return "Heure inconnue";
        }
    }

    private String formatEmailDate(String rawDate) {
        try {
            if (rawDate == null || rawDate.isEmpty()) {
                return "Aujourd'hui";
            }
            
            // Simple formatter pour extraire juste l'heure
            if (rawDate.contains("T")) {
                String[] parts = rawDate.split("T");
                if (parts.length > 1) {
                    return parts[1].substring(0, 5); // HH:mm
                }
            }
            
            return "Aujourd'hui";
        } catch (Exception e) {
            return "Aujourd'hui";
        }
    }

    private String generateMeetingTip(Event event, String meetLink) {
        String title = event.getSummary() != null ? event.getSummary().toLowerCase() : "";
        
        // Conseils adaptés au type de réunion
        if (meetLink != null) {
            if (title.contains("réunion") || title.contains("meeting")) {
                return "Réunion en ligne. Cliquez sur 'Rejoindre' 5 minutes avant l'heure.";
            }
            if (title.contains("formation") || title.contains("training")) {
                return "Session de formation. Préparez vos questions à l'avance.";
            }
            if (title.contains("présentation") || title.contains("presentation")) {
                return "Présentation en ligne. Assurez-vous que votre micro fonctionne.";
            }
            return "Visioconférence. Vérifiez votre connexion internet.";
        } else {
            if (title.contains("entretien") || title.contains("interview")) {
                return "Entretien en personne. Préparez vos documents.";
            }
            if (title.contains("déjeuner") || title.contains("lunch")) {
                return "Déjeuner professionnel. Soyez ponctuel.";
            }
            return "Réunion en personne. Notez le lieu de rendez-vous.";
        }
    }

    private String generateEmailTip(String from, String subject) {
        String lowerFrom = from.toLowerCase();
        String lowerSubject = subject.toLowerCase();
        
        if (lowerFrom.contains("manager") || lowerFrom.contains("boss") || 
            lowerFrom.contains("directeur") || lowerFrom.contains("directrice")) {
            return "Message de votre supérieur. À lire en priorité.";
        }
        
        if (lowerFrom.contains("rh") || lowerFrom.contains("hr") || 
            lowerFrom.contains("ressources humaines")) {
            return "Message des ressources humaines. Important pour vos informations personnelles.";
        }
        
        if (lowerFrom.contains("it") || lowerFrom.contains("informatique")) {
            return "Message du service informatique. Peut concerner vos outils de travail.";
        }
        
        if (lowerSubject.contains("urgent") || lowerSubject.contains("asap")) {
            return "Message marqué comme urgent. À traiter rapidement.";
        }
        
        if (lowerSubject.contains("réunion") || lowerSubject.contains("meeting")) {
            return "Ce message concerne une réunion. Consultez votre calendrier après lecture.";
        }
        
        if (lowerSubject.contains("rapport") || lowerSubject.contains("report")) {
            return "Document à consulter. Prenez le temps de le lire attentivement.";
        }
        
        if (lowerSubject.contains("félicitations") || lowerSubject.contains("congratulations")) {
            return "Bonnes nouvelles ! Prenez un moment pour lire ce message positif.";
        }
        
        return "Nouveau message. Prenez le temps de le lire attentivement.";
    }

    private boolean isUrgentEmail(String from, String subject) {
        String lowerFrom = from.toLowerCase();
        String lowerSubject = subject.toLowerCase();
        
        // Critères d'urgence
        boolean fromImportant = lowerFrom.contains("manager") || 
                               lowerFrom.contains("directeur") || 
                               lowerFrom.contains("ceo") || 
                               lowerFrom.contains("pdg") ||
                               lowerFrom.contains("rh@") ||
                               lowerFrom.contains("hr@");
        
        boolean subjectUrgent = lowerSubject.contains("urgent") || 
                               lowerSubject.contains("important") || 
                               lowerSubject.contains("asap") ||
                               lowerSubject.contains("immédiat") ||
                               lowerSubject.contains("délai");
        
        boolean fromSystem = lowerFrom.contains("noreply") || 
                            lowerFrom.contains("no-reply") ||
                            lowerFrom.contains("alert@");
        
        return (fromImportant && !fromSystem) || subjectUrgent;
    }

    private String extractEmail(String fromField) {
        // Extraire l'adresse email d'un champ "Nom <email@domain.com>"
        if (fromField.contains("<") && fromField.contains(">")) {
            int start = fromField.indexOf("<") + 1;
            int end = fromField.indexOf(">");
            return fromField.substring(start, end);
        }
        return fromField;
    }

    private String generateDailyAdvice(List<SimpleMeeting> meetings, List<SimpleEmail> emails) {
        java.util.Calendar now = java.util.Calendar.getInstance();
        int hour = now.get(java.util.Calendar.HOUR_OF_DAY);
        int dayOfWeek = now.get(java.util.Calendar.DAY_OF_WEEK);
        
        // Conseils basés sur l'heure de la journée
        String timeAdvice;
        if (hour < 9) {
            timeAdvice = "Bonjour ! Commencez votre journée en consultant vos priorités.";
        } else if (hour < 12) {
            timeAdvice = "Bonjour ! Le matin est idéal pour traiter vos emails importants.";
        } else if (hour < 14) {
            timeAdvice = "Bon après-midi ! Vérifiez vos réunions de l'après-midi.";
        } else if (hour < 17) {
            timeAdvice = "Bon après-midi ! Période idéale pour les réunions et collaborations.";
        } else {
            timeAdvice = "Bonsoir ! Pensez à préparer vos priorités pour demain.";
        }
        
        // Conseils basés sur les réunions
        String meetingAdvice = "";
        long upcomingMeetings = meetings.stream()
                .filter(m -> m.startingSoon())
                .count();
        
        if (upcomingMeetings > 0) {
            meetingAdvice = " Vous avez " + upcomingMeetings + " réunion(s) qui commence(nt) bientôt.";
        } else if (!meetings.isEmpty()) {
            meetingAdvice = " Vous avez " + meetings.size() + " réunion(s) planifiée(s) aujourd'hui.";
        }
        
        // Conseils basés sur les emails
        String emailAdvice = "";
        long urgentEmails = emails.stream()
                .filter(e -> e.isUrgent())
                .count();
        
        if (urgentEmails > 0) {
            emailAdvice = " " + urgentEmails + " email(s) urgent(s) nécessite(nt) votre attention.";
        } else if (!emails.isEmpty()) {
            emailAdvice = " " + emails.size() + " email(s) important(s) en attente.";
        }
        
        // Conseil du vendredi
        String fridayAdvice = "";
        if (dayOfWeek == java.util.Calendar.FRIDAY) {
            fridayAdvice = " C'est vendredi ! Pensez à clôturer vos dossiers de la semaine.";
        }
        
        return timeAdvice + meetingAdvice + emailAdvice + fridayAdvice;
    }

    // --- ADDITIONAL METHODS FOR EXTENDED FUNCTIONALITY ---
    
    /**
     * Method to check if user has Google connected
     */
    public boolean hasGoogleConnection(Long userId) {
        return tokenRepository.findByUserId(userId).isPresent();
    }
    
    /**
     * Method to disconnect Google account
     */
    public void disconnectGoogle(Long userId) {
        tokenRepository.findByUserId(userId).ifPresent(tokenRepository::delete);
    }
    
    /**
     * Method to get only urgent items (for notifications)
     */

    /**
     * Create a new calendar event
     */
    /**
     * Create a new calendar event
     */
    public SimpleEvent createEvent(Long userId, String title, String description,
                                   String startTime, String endTime, String location) throws IOException {
        Credential credential = getCredential(userId);

        Calendar service = new Calendar.Builder(
                credential.getTransport(),
                GsonFactory.getDefaultInstance(),
                credential
        )
                .setApplicationName("MentorApp-Senior")
                .build();

        Event event = new Event().setSummary(title);

        if (description != null && !description.isEmpty()) {
            event.setDescription(description);
        }
        if (location != null && !location.isEmpty()) {
            event.setLocation(location);
        }

        try {
            // ✅ Convert ISO string to milliseconds using Java Time API
            long startMillis = java.time.Instant.parse(startTime).toEpochMilli();
            long endMillis = java.time.Instant.parse(endTime).toEpochMilli();

            // Create DateTime objects from milliseconds
            com.google.api.client.util.DateTime startDT =
                    new com.google.api.client.util.DateTime(startMillis);
            com.google.api.client.util.DateTime endDT =
                    new com.google.api.client.util.DateTime(endMillis);

            // Create EventDateTime with timezone
            com.google.api.services.calendar.model.EventDateTime start =
                    new com.google.api.services.calendar.model.EventDateTime()
                            .setDateTime(startDT)
                            .setTimeZone("UTC");

            com.google.api.services.calendar.model.EventDateTime end =
                    new com.google.api.services.calendar.model.EventDateTime()
                            .setDateTime(endDT)
                            .setTimeZone("UTC");

            event.setStart(start);
            event.setEnd(end);

            log.info("Inserting event into Google Calendar...");
            Event createdEvent = service.events().insert("primary", event).execute();
            log.info("Event created with ID: {}", createdEvent.getId());

            // Format response safely
            String formattedStart = createdEvent.getStart() != null &&
                    createdEvent.getStart().getDateTime() != null
                    ? formatDateTime(createdEvent.getStart().getDateTime())
                    : formatDate(createdEvent.getStart().getDate());

            String formattedEnd = createdEvent.getEnd() != null &&
                    createdEvent.getEnd().getDateTime() != null
                    ? formatDateTime(createdEvent.getEnd().getDateTime())
                    : formatDate(createdEvent.getEnd().getDate());

            return new SimpleEvent(
                    createdEvent.getSummary() != null ? createdEvent.getSummary() : "Untitled",
                    formattedStart,
                    formattedEnd,
                    createdEvent.getDescription() != null ? createdEvent.getDescription() : "",
                    createdEvent.getLocation() != null ? createdEvent.getLocation() : "",
                    createdEvent.getHtmlLink(),
                    createdEvent.getId(),
                    false
            );

        } catch (java.time.format.DateTimeParseException e) {
            throw new IOException("Invalid date format. Expected ISO 8601 format like '2024-01-15T10:00:00.000Z'. " +
                    "Received startTime: " + startTime + ", endTime: " + endTime, e);
        } catch (Exception e) {
            throw new IOException("Failed to create event: " + e.getMessage(), e);
        }
    }
    /**
     * Update an existing event
     */
    public SimpleEvent updateEvent(Long userId, String eventId, String title,
                                   String description, String location) throws IOException {
        Credential credential = getCredential(userId);

        Calendar service = new Calendar.Builder(
                credential.getTransport(),
                GsonFactory.getDefaultInstance(),
                credential
        )
                .setApplicationName("MentorApp-Senior")
                .build();

        Event event = service.events().get("primary", eventId).execute();

        if (title != null) event.setSummary(title);
        if (description != null) event.setDescription(description);
        if (location != null) event.setLocation(location);

        Event updatedEvent = service.events().update("primary", eventId, event).execute();

        return new SimpleEvent(
                updatedEvent.getSummary(),
                formatDateTime(updatedEvent.getStart().getDateTime()),
                formatDateTime(updatedEvent.getEnd().getDateTime()),
                updatedEvent.getDescription(),
                updatedEvent.getLocation(),
                updatedEvent.getHtmlLink(),
                updatedEvent.getId(),
                false
        );
    }

    /**
     * Delete a calendar event
     */
    public void deleteEvent(Long userId, String eventId) throws IOException {
        Credential credential = getCredential(userId);

        Calendar service = new Calendar.Builder(
                credential.getTransport(),
                GsonFactory.getDefaultInstance(),
                credential
        )
                .setApplicationName("MentorApp-Senior")
                .build();

        service.events().delete("primary", eventId).execute();
    }
}