import axios from 'axios';

const API_BASE_URL = '/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: { 'Content-Type': 'application/json' },
});

const handle = async (promise) => {
    try {
        const res = await promise;
        return res.data;
    } catch (err) {
        const message = err?.response?.data?.message || err.message || 'Request failed';
        throw new Error(message);
    }
};

export const userAPI = {
    createUser: (data) => handle(api.post('/users', data)),
    getAllUsers: () => handle(api.get('/users')),
    getUserById: (id) => handle(api.get(`/users/${id}`)),
    getUserByUsername: (username) => handle(api.get(`/users/username/${encodeURIComponent(username)}`)),
    updateUser: (id, data) => handle(api.put(`/users/${id}`, data)),
    recordLogin: (id) => handle(api.post(`/users/${id}/login`)),
};

export const enhancedChatAPI = {
    // Enhanced contextual chat
    sendContextualMessage: (data) => {
        console.log('📤 [API] Sending contextual message:', JSON.stringify(data, null, 2));



        // 🔴 DEBUG - Check what's actually in data
        console.log('📤 [API] Data.userId:', data.userId);
        console.log('📤 [API] Data.user_id:', data.user_id);
        console.log('📤 [API] Full data object:', JSON.stringify(data, null, 2));

        // 🔴 FORCE userId to be a string, even if it's undefined
        const userId = String(data.user_id || data.userId || '');

        if (!userId || userId === 'undefined' || userId === 'null') {
            console.error('❌ [API] ERROR: Invalid userId:', userId);
            throw new Error('Valid User ID is required');
        }
        // 🔴 FIX - Make sure we have the userId
        if (!data.userId && !data.user_id) {
            console.error('❌ [API] ERROR: userId is missing!', data);
            throw new Error('User ID is required. Received data: ' + JSON.stringify(data));
        }

        // 🔴 NORMALIZE - Use consistent field names
        const requestData = {
            query: data.query || '',
            user_id: data.user_id || data.userId || '',  // Make sure it's not undefined
            include_app_data: data.include_app_data !== false,
            include_knowledge_base: data.include_knowledge_base !== false,
            max_tokens: data.max_tokens || 2000
        };

        return handle(api.post('/enhanced-chat/contextual-message', requestData));
    },


    // Get contextual suggestions
    getSuggestions: (userId, context = null) => {
        console.log('📤 Getting suggestions for user:', userId);
        return handle(api.get(`/enhanced-chat/suggestions/${userId}`, { params: { context } }));
    },

    // Index app data
    indexAppData: (data) => handle(api.post('/enhanced-chat/index-app-data', data)),

    // Clear app data
    clearAppData: (userId) => handle(api.delete(`/enhanced-chat/clear-app-data/${userId}`)),

    // RAG health check
    getRagHealth: () => handle(api.get('/enhanced-chat/rag-health')),
};

export const chatAPI = {
    sendMessage: ({ userId, message, useEnhanced = true }) => {
        if (useEnhanced) {
            return handle(api.post('/enhanced-chat/contextual-message', {
                query: message,
                userId: userId,
                includeAppData: true,
                includeKnowledgeBase: true,
                maxTokens: 2000
            }));
        } else {
            return handle(api.post('/chat/message', { userId, message }));
        }
    },
    getChatHistory: (userId) => handle(api.get(`/chat/history/${userId}`)),
    getRecentChatHistory: (userId, limit = 10) => handle(api.get(`/chat/history/${userId}/recent`, { params: { limit } })),
    getEmailHelp: (data) => handle(api.post('/chat/email-help', data)), // NEW
};

export const gamificationAPI = {
    getUserStats: (userId) => handle(api.get(`/gamification/users/${userId}/stats`)),
    getUserAchievements: (userId) => handle(api.get(`/gamification/users/${userId}/achievements`)),
    getCompletedAchievements: (userId) => handle(api.get(`/gamification/users/${userId}/achievements/completed`)),
    getAllAchievements: () => handle(api.get('/gamification/achievements')),
    getLeaderboard: () => handle(api.get('/gamification/leaderboard')),
};

export const recommendationAPI = {
    generateRecommendations: (userId) => handle(api.post(`/recommendations/users/${userId}/generate`)),
    getRecommendations: (userId) => handle(api.get(`/recommendations/users/${userId}`)),
    dismissRecommendation: (recId) => handle(api.post(`/recommendations/${recId}/dismiss`)),
    startLearningSkill: (userId, skillId) => handle(api.post(`/recommendations/users/${userId}/skills/${skillId}/start`)),
    getUserSkills: (userId) => handle(api.get(`/recommendations/users/${userId}/skills`)),
    updateProficiency: (userId, skillId, proficiency) => handle(api.put(`/recommendations/users/${userId}/skills/${skillId}/proficiency`, { proficiency })),
    getAllSkills: () => handle(api.get('/recommendations/skills')),
};
export const googleAPI = {
    getAuthUrl: (userId) => handle(api.get(`/google/auth-url`, { params: { userId } })),
    getCriticalDigest: (userId) => handle(api.get(`/google/critical-digest`, { params: { userId } })),
    createEvent: (data) => handle(api.post('/google/calendar/events', data)),
    updateEvent: (data) => handle(api.put('/google/calendar/events', data)),
    deleteEvent: (userId, eventId) => handle(api.delete(`/google/calendar/events/${userId}/${eventId}`)),
    getUserEvents: (userId) => handle(api.get(`/google/calendar/events/${userId}`)),
    getUpcomingEvents: (userId, days = 7) => handle(api.get(`/google/calendar/events/${userId}/upcoming`, { params: { days } })),
};



export const taskAPI = {
    createTask: (data) => handle(api.post('/tasks', data)),
    getUserTasks: (userId, completed = null) => handle(api.get(`/tasks/${userId}`, { params: { completed } })),
    completeTask: (taskId) => handle(api.post(`/tasks/${taskId}/complete`)),
    deleteTask: (taskId) => handle(api.delete(`/tasks/${taskId}`)),
    updateTask: (taskId, data) => handle(api.put(`/tasks/${taskId}`, data)), // ✅ ADD THIS LINE
    getTaskCount: (userId, completed = null) => handle(api.get(`/tasks/${userId}/count`, { params: { completed } })),
};
