import React, { useState, useEffect } from 'react';
import {
    LogOut,
    Sparkles
} from 'lucide-react';
import { userAPI, gamificationAPI, chatAPI, recommendationAPI, googleAPI, enhancedChatAPI, taskAPI } from './services/api';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import AuthWrapper from './components/auth/AuthWrapper';
import Dashboard from './components/dashboard/Dashboard';
import PriorityUpdatesSection from './components/dashboard/PriorityUpdatesSection';
import PriorityUpdatesModalContent from './components/dashboard/PriorityUpdatesModalContent';
import ModalOverlay from './components/modals/ModalOverlay';
import EmailHelpModal from './components/modals/EmailHelpModal';
import MeetingHelpModal from './components/modals/MeetingHelpModal';
import CalendarHelpModal from './components/modals/CalendarHelpModal';
import GmailHelpModal from './components/modals/GmailHelpModal';
import CreateEventModal from './components/modals/CreateEventModal';
import EditEventModal from './components/modals/EditEventModal';
import CreateTaskModal from './components/modals/CreateTaskModal';
import EditTaskModal from './components/modals/EditTaskModal';

export default function App() {
    // Main states
    const [user, setUser] = useState(null);
    const [loginForm, setLoginForm] = useState({ username: '', password: '' });
    const [registerForm, setRegisterForm] = useState({
        username: '',
        password: '',
        confirmPassword: '',
        fullName: '',
        email: '',
        department: 'Engineering'
    });
    const [isRegistering, setIsRegistering] = useState(false);
    const [loading, setLoading] = useState(false);

    // Stats states
    const [stats, setStats] = useState(null);
    const [recentChats, setRecentChats] = useState([]);
    const [achievements, setAchievements] = useState([]);
    const [leaderboard, setLeaderboard] = useState([]);
    const [recommendations, setRecommendations] = useState([]);
    const [digest, setDigest] = useState(null);
    const [googleConnected, setGoogleConnected] = useState(false);
    const [connectingGoogle, setConnectingGoogle] = useState(false);

    // Chat states
    const [chatMessages, setChatMessages] = useState([]);
    const [chatInput, setChatInput] = useState('');
    const [sendingMessage, setSendingMessage] = useState(false);

    // Modal states
    const [activeModal, setActiveModal] = useState(null);

    // Email Help states
    const [selectedEmail, setSelectedEmail] = useState(null);
    const [showEmailHelp, setShowEmailHelp] = useState(false);

    // Suggestions states
    const [suggestions, setSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [ragHealth, setRagHealth] = useState(null);
    const [useEnhancedChat, setUseEnhancedChat] = useState(true);

    // Modal states
    const [showMeetingHelp, setShowMeetingHelp] = useState(false);
    const [showCalendarHelp, setShowCalendarHelp] = useState(false);
    const [showEventModal, setShowEventModal] = useState(false);
    const [showTaskModal, setShowTaskModal] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [userTasks, setUserTasks] = useState([]);
    const [pendingTasks, setPendingTasks] = useState([]);
    const [showTaskEditModal, setShowTaskEditModal] = useState(false);
    const [editingTask, setEditingTask] = useState(null);
    const [showEventEditModal, setShowEventEditModal] = useState(false);
    const [editingEvent, setEditingEvent] = useState(null);
    const [showGmailHelp, setShowGmailHelp] = useState(false);
    const [eventForm, setEventForm] = useState({
        title: '',
        description: '',
        startTime: '',
        endTime: '',
        location: ''
    });

    useEffect(() => {
        if (user) {
            loadDashboardData();
            loadSuggestions();
            loadUserTasks();

            // Sync app data periodically
            const syncInterval = setInterval(() => {
                if (googleConnected && digest) {
                    syncAppDataToRAG();
                }
            }, 300000);

            return () => clearInterval(syncInterval);
        }
    }, [user]);

    useEffect(() => {
        window.loadUserTasks = loadUserTasks;
        return () => {
            delete window.loadUserTasks;
        };
    }, [user]);

    const syncAppDataToRAG = async () => {
        if (!user || !digest) return;

        try {
            const appDataList = [];

            // Add emails
            if (digest.emails && digest.emails.length > 0) {
                digest.emails.forEach(email => {
                    appDataList.push({
                        id: `email_${Date.now()}_${Math.random()}`,
                        subject: email.subject,
                        sender: email.sender,
                        date: email.date,
                        content: `Email: ${email.subject} from ${email.sender}`,
                        is_urgent: email.isUrgent,
                        view_link: email.viewLink,
                        user_id: user.id.toString()
                    });
                });
            }

            // Add meetings
            if (digest.meetings && digest.meetings.length > 0) {
                digest.meetings.forEach(meeting => {
                    appDataList.push({
                        id: `meeting_${Date.now()}_${Math.random()}`,
                        title: meeting.title,
                        time: meeting.time,
                        description: meeting.description,
                        meet_link: meeting.meetLink,
                        starting_soon: meeting.startingSoon,
                        user_id: user.id.toString()
                    });
                });
            }

            if (appDataList.length > 0) {
                console.log('📤 Syncing app data:', {
                    userId: user.id.toString(),
                    dataType: "mixed",
                    count: appDataList.length,
                    sample: appDataList[0]
                });

                await enhancedChatAPI.indexAppData({
                    user_id: user.id.toString(),
                    data_type: "mixed",
                    data_list: appDataList
                });
                console.log(`✅ Synced ${appDataList.length} app data items to RAG`);
            }
        } catch (error) {
            console.error('Error syncing app data:', error);
            console.error('Full error:', error.response?.data || error.message);
        }
    };

    const loadDashboardData = async () => {
        try {
            const [statsData, chats, achievs, board, recs] = await Promise.all([
                gamificationAPI.getUserStats(user.id),
                chatAPI.getRecentChatHistory(user.id, 20),
                gamificationAPI.getUserAchievements(user.id),
                gamificationAPI.getLeaderboard(),
                recommendationAPI.getRecommendations(user.id),
            ]);

            setStats(statsData);
            setRecentChats(chats);
            setChatMessages(chats);
            setAchievements(achievs);
            setLeaderboard(board);
            setRecommendations(recs);

            // Try to get digest
            try {
                const digestData = await googleAPI.getCriticalDigest(user.id);
                if (digestData) {
                    setDigest(digestData);
                    setGoogleConnected(true);
                }
            } catch (e) {
                console.log('Google not connected or error retrieving');
                setGoogleConnected(false);
                setDigest(null);
            }
        } catch (error) {
            console.error('Error loading dashboard:', error);
        }
    };

    const loadUserTasks = async () => {
        if (!user) return;

        try {
            const tasks = await taskAPI.getUserTasks(user.id, false);
            setUserTasks(tasks);
        } catch (error) {
            console.error('Error loading tasks:', error);
        }
    };

    const handleEmailQuestion = async (question) => {
        if (!selectedEmail || !user) return;
        setChatInput(question);
        setTimeout(() => {
            document.querySelector('input[placeholder="Ask anything..."]')?.focus();
        }, 100);
    };

    const handleLogin = async () => {
        if (!loginForm.username || !loginForm.password) return;
        setLoading(true);
        try {
            const userData = await userAPI.getUserByUsername(loginForm.username);
            if (!userData || userData.password !== loginForm.password) {
                alert('Invalid username or password');
                setLoading(false);
                return;
            }
            await userAPI.recordLogin(userData.id);
            setUser(userData);
        } catch (error) {
            alert(error.message);
        }
        setLoading(false);
    };

    const handleRegister = async () => {
        if (!registerForm.username || !registerForm.password || !registerForm.fullName || !registerForm.email) {
            alert('Please fill in all required fields');
            return;
        }

        if (registerForm.password !== registerForm.confirmPassword) {
            alert('Passwords do not match');
            return;
        }

        if (registerForm.password.length < 6) {
            alert('Password must be at least 6 characters long');
            return;
        }

        setLoading(true);
        try {
            const userData = await userAPI.createUser({
                username: registerForm.username,
                password: registerForm.password,
                fullName: registerForm.fullName,
                email: registerForm.email,
                department: registerForm.department
            });

            await userAPI.recordLogin(userData.id);
            setUser(userData);
            alert('Registration successful! Welcome to the platform.');
        } catch (error) {
            alert('Registration failed: ' + error.message);
        }
        setLoading(false);
    };

    const handleLogout = () => {
        setUser(null);
        setChatMessages([]);
        setGoogleConnected(false);
        setDigest(null);
        setSelectedEmail(null);
        setShowEmailHelp(false);
    };

    const handleConnectGoogle = async () => {
        setConnectingGoogle(true);
        try {
            const authUrl = await googleAPI.getAuthUrl(user.id);
            const authWindow = window.open(authUrl, '_blank', 'width=600,height=700');

            if (!authWindow) {
                alert("Pop-up blocked! Please allow pop-ups for this site.");
                setConnectingGoogle(false);
                return;
            }

            const checkInterval = setInterval(async () => {
                try {
                    const digestData = await googleAPI.getCriticalDigest(user.id);

                    if (digestData) {
                        setDigest(digestData);
                        setGoogleConnected(true);
                        setConnectingGoogle(false);
                        clearInterval(checkInterval);

                        if (authWindow && !authWindow.closed) {
                            authWindow.close();
                        }
                    }
                } catch (e) {
                    console.log("Waiting for token registration...");
                }
            }, 3000);

            setTimeout(() => {
                clearInterval(checkInterval);
                setConnectingGoogle(false);
            }, 120000);

        } catch (error) {
            alert('Error: ' + error.message);
            setConnectingGoogle(false);
        }
    };

    const loadSuggestions = async () => {
        if (!user) return;

        try {
            const suggestionData = await enhancedChatAPI.getSuggestions(user.id, "general");
            setSuggestions(suggestionData.suggestions || []);

            const healthData = await enhancedChatAPI.getRagHealth();
            setRagHealth(healthData);

        } catch (error) {
            console.error('Error loading suggestions:', error);
            setSuggestions([
                "What are my upcoming meetings?",
                "Show me urgent emails",
                "Help me with email responses",
                "What should I work on today?",
                "Summarize my recent activity"
            ]);
        }
    };

    const sendMessage = async () => {
        console.log('🚀 === SEND MESSAGE START ===');
        console.log('👤 Current user:', user);
        console.log('👤 User ID:', user?.id);
        console.log('📝 Chat input:', chatInput);
        console.log('🔗 Google connected:', googleConnected);
        console.log('🤖 Use enhanced chat:', useEnhancedChat);

        if (!chatInput.trim() || sendingMessage) return;

        if (!user) {
            console.error('❌ CRITICAL: User is null!');
            alert('User session expired. Please log in again.');
            handleLogout();
            return;
        }

        if (!user.id) {
            console.error('❌ CRITICAL: User.id is undefined!');
            console.error('User object:', JSON.stringify(user, null, 2));
            alert('User ID missing. Please log in again.');
            handleLogout();
            return;
        }

        const newMsg = {
            id: Date.now(),
            userMessage: chatInput,
            botResponse: '',
            pointsEarned: 0
        };

        setChatMessages([...chatMessages, newMsg]);
        setChatInput('');
        setSendingMessage(true);

        try {
            let response;

            if (useEnhancedChat && googleConnected) {
                console.log('📤 Sending contextual query for user ID:', user.id);

                const requestPayload = {
                    query: chatInput,
                    user_id: user.id.toString(),
                    include_app_data: true,
                    include_knowledge_base: true,
                    max_tokens: 2000
                };

                console.log('📤 Request payload:', JSON.stringify(requestPayload, null, 2));

                response = await enhancedChatAPI.sendContextualMessage(requestPayload);
                console.log('✅ Contextual response:', response);

                loadSuggestions();
            } else {
                console.log('📤 Sending regular chat message for user:', user.id);
                response = await chatAPI.sendMessage({
                    userId: user.id,
                    message: chatInput,
                    useEnhanced: false
                });
            }

            setChatMessages(prev => prev.map(m =>
                m.id === newMsg.id
                    ? {
                        ...m,
                        botResponse: response.answer || response.response || response.botResponse || 'No response',
                        pointsEarned: response.pointsEarned || 0
                    }
                    : m
            ));

            const newStats = await gamificationAPI.getUserStats(user.id);
            setStats(newStats);
        } catch (error) {
            console.error('Error sending message:', error);
            alert('Failed to send message: ' + error.message);
        } finally {
            setSendingMessage(false);
        }
    };

    const handleAddTask = async (task) => {
        if (!user) return;

        try {
            await taskAPI.createTask({
                userId: user.id,
                title: task.title,
                description: task.description,
                dueDate: task.dueDate,
                priority: task.priority,
                sourceEmailSubject: selectedEmail?.subject || null
            });

            loadUserTasks();
            alert('✅ Task added successfully!');
        } catch (error) {
            console.error('Error adding task:', error);
            alert('Failed to add task: ' + error.message);
        }
    };

    const handleCompleteTask = async (taskId) => {
        try {
            await taskAPI.completeTask(taskId);
            loadUserTasks();
        } catch (error) {
            console.error('Error completing task:', error);
            alert('Failed to complete task: ' + error.message);
        }
    };

    const handleDeleteTask = async (taskId) => {
        if (!window.confirm('Are you sure you want to delete this task?')) return;

        try {
            await taskAPI.deleteTask(taskId);
            loadUserTasks();
        } catch (error) {
            console.error('Error deleting task:', error);
            alert('Failed to delete task: ' + error.message);
        }
    };

    const handleUpdateTask = async (taskId, updatedData) => {
        try {
            console.log('📝 Updating task:', taskId, updatedData);

            let dueDateISO = null;
            if (updatedData.dueDate) {
                dueDateISO = new Date(updatedData.dueDate).toISOString();
            }

            await taskAPI.updateTask(taskId, {
                title: updatedData.title,
                description: updatedData.description,
                dueDate: dueDateISO || 'No deadline',
                priority: updatedData.priority
            });

            setShowTaskEditModal(false);
            setEditingTask(null);
            loadUserTasks();
            alert('✅ Task updated successfully!');
        } catch (error) {
            console.error('Error updating task:', error);
            alert('Failed to update task: ' + error.message);
        }
    };

    const handleCreateEvent = async () => {
        if (!user || !eventForm.title || !eventForm.startTime || !eventForm.endTime) {
            alert('Please fill in all required fields');
            return;
        }

        const startDate = new Date(eventForm.startTime);
        const endDate = new Date(eventForm.endTime);

        if (endDate <= startDate) {
            alert('End time must be after start time');
            return;
        }

        try {
            const startISO = startDate.toISOString();
            const endISO = endDate.toISOString();

            console.log('📅 Creating local event:', {
                title: eventForm.title,
                startTime: startISO,
                endTime: endISO
            });

            await googleAPI.createEvent({
                userId: user.id,
                title: eventForm.title.trim(),
                description: eventForm.description?.trim() || '',
                startTime: startISO,
                endTime: endISO,
                location: eventForm.location?.trim() || '',
                isAllDay: false
            });

            console.log('✅ Event created successfully');

            setShowEventModal(false);
            setEventForm({
                title: '',
                description: '',
                startTime: '',
                endTime: '',
                location: ''
            });

            await loadDashboardData();

            alert('✅ Event created successfully in your local calendar!');

        } catch (error) {
            console.error('❌ Error creating event:', error);

            let errorMessage = 'Failed to create event';
            if (error.response?.data?.error) {
                errorMessage = error.response.data.error;
            } else if (error.message) {
                errorMessage = error.message;
            }

            alert(errorMessage);
        }
    };

    const handleDeleteEvent = async (eventId) => {
        if (!window.confirm('Are you sure you want to delete this event?')) return;

        try {
            console.log('🗑️ Deleting event:', eventId);

            await googleAPI.deleteEvent(user.id, eventId);

            console.log('✅ Event deleted successfully');

            await loadDashboardData();

            alert('✅ Event deleted successfully!');
        } catch (error) {
            console.error('❌ Error deleting event:', error);
            alert('Failed to delete event: ' + error.message);
        }
    };

    const handleUpdateEvent = async (eventId, updatedData) => {
        if (!updatedData.title || !updatedData.startTime || !updatedData.endTime) {
            alert('Please fill in all required fields');
            return;
        }

        const startDate = new Date(updatedData.startTime);
        const endDate = new Date(updatedData.endTime);

        if (endDate <= startDate) {
            alert('End time must be after start time');
            return;
        }

        try {
            const startISO = startDate.toISOString();
            const endISO = endDate.toISOString();

            await googleAPI.updateEvent({
                userId: user.id,
                eventId: eventId,
                title: updatedData.title,
                description: updatedData.description || '',
                location: updatedData.location || '',
                startTime: startISO,
                endTime: endISO
            });

            setShowEventEditModal(false);
            setEditingEvent(null);
            await loadDashboardData();
            alert('✅ Event updated successfully!');
        } catch (error) {
            console.error('Error updating event:', error);
            alert('Failed to update event: ' + error.message);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            if (user) {
                sendMessage();
            } else if (isRegistering) {
                handleRegister();
            } else {
                handleLogin();
            }
        }
    };

    const resetForms = () => {
        setLoginForm({ username: '', password: '' });
        setRegisterForm({
            username: '',
            password: '',
            confirmPassword: '',
            fullName: '',
            email: '',
            department: 'Engineering'
        });
    };

    const PriorityUpdatesSectionWrapper = () => (
        <PriorityUpdatesSection
            googleConnected={googleConnected}
            digest={digest}
            user={user}
            userTasks={userTasks}
            handleConnectGoogle={handleConnectGoogle}
            connectingGoogle={connectingGoogle}
            setActiveModal={setActiveModal}
            setShowMeetingHelp={setShowMeetingHelp}
            setShowEventModal={setShowEventModal}
            setShowCalendarHelp={setShowCalendarHelp}
            setEditingEvent={setEditingEvent}
            setShowEventEditModal={setShowEventEditModal}
            handleDeleteEvent={handleDeleteEvent}
            setShowTaskModal={setShowTaskModal}
            setEditingTask={setEditingTask}
            setShowTaskEditModal={setShowTaskEditModal}
            handleCompleteTask={handleCompleteTask}
            handleDeleteTask={handleDeleteTask}
            setShowGmailHelp={setShowGmailHelp}
            setSelectedEmail={setSelectedEmail}
            setShowEmailHelp={setShowEmailHelp}
            syncAppDataToRAG={syncAppDataToRAG}
        />
    );

    if (!user) {
        return (
            <AuthWrapper>
                {!isRegistering ? (
                    <Login
                        loginForm={loginForm}
                        setLoginForm={setLoginForm}
                        handleLogin={handleLogin}
                        loading={loading}
                        handleKeyPress={handleKeyPress}
                        setIsRegistering={setIsRegistering}
                        resetForms={resetForms}
                    />
                ) : (
                    <Register
                        registerForm={registerForm}
                        setRegisterForm={setRegisterForm}
                        handleRegister={handleRegister}
                        loading={loading}
                        handleKeyPress={handleKeyPress}
                        setIsRegistering={setIsRegistering}
                        resetForms={resetForms}
                    />
                )}
            </AuthWrapper>
        );
    }

    return (
        <div className="h-screen bg-gradient-to-br from-slate-50 to-slate-100 text-slate-800 flex flex-col overflow-hidden">
            <header className="flex-shrink-0 border-b border-slate-200 bg-white/90 backdrop-blur-sm">
                <div className="px-6 py-4 flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-700 to-indigo-800 bg-clip-text text-transparent">
                            Welcome back, {user.fullName}
                        </h1>
                        <p className="text-slate-600 text-sm mt-1">Continue your professional development</p>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="text-sm text-slate-600">
                            {user.department} • Level {stats?.level || 0}
                        </div>
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-all text-slate-700"
                        >
                            <LogOut className="w-4 h-4" />
                            <span>Logout</span>
                        </button>
                    </div>
                </div>
            </header>

            <Dashboard
                user={user}
                stats={stats}
                recommendations={recommendations}
                achievements={achievements}
                leaderboard={leaderboard}
                chatMessages={chatMessages}
                chatInput={chatInput}
                setChatInput={setChatInput}
                sendMessage={sendMessage}
                sendingMessage={sendingMessage}
                handleKeyPress={handleKeyPress}
                setActiveModal={setActiveModal}
                showSuggestions={showSuggestions}
                setShowSuggestions={setShowSuggestions}
                suggestions={suggestions}
                loadDashboardData={loadDashboardData}
                PriorityUpdatesSection={PriorityUpdatesSectionWrapper}
            />

            {/* Modals */}
            {activeModal === 'priority-updates' && digest && (
                <ModalOverlay onClose={() => setActiveModal(null)}>
                    <PriorityUpdatesModalContent
                        digest={digest}
                        user={user}
                        userTasks={userTasks}
                        setActiveModal={setActiveModal}
                        setShowMeetingHelp={setShowMeetingHelp}
                        setShowEventModal={setShowEventModal}
                        setShowCalendarHelp={setShowCalendarHelp}
                        setShowTaskModal={setShowTaskModal}
                        setShowEventEditModal={setShowEventEditModal}
                        setEditingEvent={setEditingEvent}
                        handleDeleteEvent={handleDeleteEvent}
                        setSelectedEmail={setSelectedEmail}
                        setShowEmailHelp={setShowEmailHelp}
                        setShowGmailHelp={setShowGmailHelp}
                        setGoogleConnected={setGoogleConnected}
                        setDigest={setDigest}
                        loadDashboardData={loadDashboardData}
                        handleCompleteTask={handleCompleteTask}
                        handleDeleteTask={handleDeleteTask}
                    />
                </ModalOverlay>
            )}

            {/* Email Help Modal - FIXED: Use exact props from original working code */}
            {showEmailHelp && selectedEmail && (
                <EmailHelpModal
                    email={selectedEmail}
                    onClose={() => {
                        setShowEmailHelp(false);
                        setSelectedEmail(null);
                    }}
                    onAskQuestion={handleEmailQuestion}
                />
            )}

            {/* Other modals */}
            {showGmailHelp && (
                <GmailHelpModal
                    onClose={() => setShowGmailHelp(false)}
                    onAskQuestion={(question) => {
                        setChatInput(question);
                        setShowGmailHelp(false);
                        setTimeout(() => {
                            sendMessage();
                        }, 100);
                    }}
                />
            )}

            {showMeetingHelp && (
                <MeetingHelpModal
                    onClose={() => setShowMeetingHelp(false)}
                    onAskQuestion={(question) => {
                        setChatInput(question);
                        setShowMeetingHelp(false);
                        setTimeout(() => {
                            sendMessage();
                        }, 100);
                    }}
                />
            )}

            {showCalendarHelp && (
                <CalendarHelpModal
                    onClose={() => setShowCalendarHelp(false)}
                    onAskQuestion={(question) => {
                        setChatInput(question);
                        setShowCalendarHelp(false);
                        setTimeout(() => {
                            sendMessage();
                        }, 100);
                    }}
                />
            )}

            {showEventModal && (
                <CreateEventModal
                    onClose={() => {
                        setShowEventModal(false);
                        setEventForm({ title: '', description: '', startTime: '', endTime: '', location: '' });
                    }}
                    onSubmit={handleCreateEvent}
                    eventForm={eventForm}
                    setEventForm={setEventForm}
                />
            )}

            {showEventEditModal && editingEvent && (
                <EditEventModal
                    event={editingEvent}
                    onClose={() => {
                        setShowEventEditModal(false);
                        setEditingEvent(null);
                    }}
                    onSubmit={handleUpdateEvent}
                />
            )}

            {showTaskModal && (
                <CreateTaskModal
                    onClose={() => setShowTaskModal(false)}
                    onSubmit={loadUserTasks}
                    user={user}
                />
            )}

            {showTaskEditModal && editingTask && (
                <EditTaskModal
                    task={editingTask}
                    onClose={() => {
                        setShowTaskEditModal(false);
                        setEditingTask(null);
                    }}
                    onSubmit={handleUpdateTask}
                    user={user}
                />
            )}
        </div>
    );
}