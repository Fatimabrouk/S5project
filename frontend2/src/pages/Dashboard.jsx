// Dashboard.jsx

import React from 'react';
import { gamificationAPI, chatAPI, googleAPI } from '../services/api'; // Import googleAPI

export default function Dashboard() {
    const [stats, setStats] = React.useState(null);
    const [recent, setRecent] = React.useState([]);
    const [digest, setDigest] = React.useState(null); // State for critical digest
    const [tokenExists, setTokenExists] = React.useState(false); // State for token check
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState('');

    const user = React.useMemo(() => {
        const raw = localStorage.getItem('currentUser');
        return raw ? JSON.parse(raw) : null;
    }, []);

    // --- GOOGLE INTEGRATION LOGIC ---

    const checkAndFetchDigest = React.useCallback(async (userId) => {
        try {
            const d = await googleAPI.getCriticalDigest(userId);
            setDigest(d);
            setTokenExists(true);
        } catch (e) {
            if (e.message.includes('400') || e.message.includes('401')) {
                // 400/401 indicates token is missing or expired/invalid
                setTokenExists(false);
                setDigest(null);
            } else {
                setError(e.message);
            }
        }
    }, []);

    const handleConnectGoogle = async () => {
        try {
            const url = await googleAPI.getAuthUrl(user.id);
            window.location.href = url; // Redirect user to Google sign-in
        } catch (e) {
            setError(e.message);
        }
    };

    // --- INITIAL DATA FETCH ---

    React.useEffect(() => {
        let mounted = true;
        async function fetchAll() {
            if (!user?.id) return;

            try {
                const [s, r] = await Promise.all([
                    gamificationAPI.getUserStats(user.id),
                    chatAPI.getRecentChatHistory(user.id, 5)
                ]);
                if (!mounted) return;
                setStats(s);
                setRecent(r);

                // CHECK GOOGLE STATUS AND FETCH DIGEST
                await checkAndFetchDigest(user.id);

            } catch (e) {
                setError(e.message);
            } finally {
                setLoading(false);
            }
        }
        if (user?.id) fetchAll();
        return () => { mounted = false; };
    }, [user?.id, checkAndFetchDigest]);

    // --- RENDER ---

    if (loading) return <div>Loading dashboard…</div>;
    if (error) return <div className="text-red-600">{error}</div>;

    return (
        <div className="space-y-6">

            {/* 1. CRITICAL DIGEST SECTION */}
            <CriticalDigestCard
                digest={digest}
                tokenExists={tokenExists}
                onConnect={handleConnectGoogle}
            />

            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard title="Level" value={stats?.level ?? '-'} />
                <MetricCard title="Total Points" value={stats?.totalPoints ?? '-'} />
                <MetricCard title="Messages" value={stats?.messagesSent ?? '-'} />
                <MetricCard title="Daily Streak" value={stats?.dailyStreak ?? 0} />
            </section>

            {/* 2. RECENT ACTIVITY SECTION */}
            <section className="card">
                <div className="card-header">Recent Activity</div>
                <div className="card-body divide-y divide-gray-100">
                    {recent?.length === 0 && (
                        <div className="text-sm text-gray-500">No recent chats. Head to Chat to start.</div>
                    )}
                    {recent?.map((m) => (
                        <div key={m.id} className="py-3">
                            <div className="text-sm text-gray-900">You: {m.userMessage}</div>
                            <div className="text-sm text-gray-600 mt-1">AI: {m.botResponse}</div>
                            <div className="text-xs text-gray-500 mt-1">Points earned: {m.pointsEarned ?? 0}</div>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}

// ... MetricCard component remains the same ...

function MetricCard({ title, value }) {
    return (
        <div className="card">
            <div className="card-body">
                <div className="text-sm text-gray-500">{title}</div>
                <div className="mt-1 text-2xl font-semibold text-gray-900">{value}</div>
            </div>
        </div>
    );
}


function CriticalDigestCard({ digest, tokenExists, onConnect }) {
    if (!tokenExists) {
        return (
            <section className="card bg-yellow-50 border-yellow-300">
                <div className="card-body flex justify-between items-center">
                    <div className="text-sm font-semibold text-yellow-800">
                        Connect your Google Account to see your daily meetings and important announcements!
                    </div>
                    <button onClick={onConnect} className="btn-primary bg-yellow-600 hover:bg-yellow-700">
                        Connect Google
                    </button>
                </div>
            </section>
        );
    }

    const nextMeeting = digest?.meetings?.[0];
    const newEmailsCount = digest?.importantEmails?.length || 0;

    return (
        <section className="card bg-blue-50 border-blue-300">
            <div className="card-header bg-blue-100 text-blue-800 font-bold">
                Today's Critical Digest
            </div>
            <div className="card-body space-y-3">
                {nextMeeting && (
                    <p className="text-sm text-blue-900">
                        📅 **Next Meeting:** {nextMeeting.summary || 'Untitled'} at {new Date(nextMeeting.start.dateTime || nextMeeting.start.date).toLocaleTimeString()} ({nextMeeting.location || 'Online'})
                    </p>
                )}

                {newEmailsCount > 0 && (
                    <p className="text-sm text-blue-900">
                        ✉️ **New Announcements:** You have {newEmailsCount} unread emails matching "Promotion" or "Deadline".
                    </p>
                )}

                {digest?.chatAnnouncement && (
                    <p className="text-sm text-blue-900">
                        📣 **Chat Update:** {digest.chatAnnouncement}
                    </p>
                )}

                {!nextMeeting && newEmailsCount === 0 && (
                    <p className="text-sm text-gray-700">
                        You're all clear! No critical meetings or new announcements found for the next 48 hours.
                    </p>
                )}
            </div>
        </section>
    );
}

