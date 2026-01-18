import React from 'react';
import { recommendationAPI } from '../services/api';

export default function Recommendations() {
    const [recommendations, setRecommendations] = React.useState([]);
    const [userSkills, setUserSkills] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [generating, setGenerating] = React.useState(false);
    const [error, setError] = React.useState('');

    const user = React.useMemo(() => {
        const raw = localStorage.getItem('currentUser');
        return raw ? JSON.parse(raw) : null;
    }, []);

    const fetchData = React.useCallback(async () => {
        if (!user?.id) return;
        try {
            const [recs, skills] = await Promise.all([
                recommendationAPI.getRecommendations(user.id),
                recommendationAPI.getUserSkills(user.id),
            ]);
            setRecommendations(recs);
            setUserSkills(skills);
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
            setGenerating(false);
        }
    }, [user?.id]);

    React.useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleGenerate = async () => {
        setGenerating(true);
        setError('');
        try {
            await recommendationAPI.generateRecommendations(user.id);
            await fetchData();
        } catch (e) {
            setError(e.message);
            setGenerating(false);
        }
    };

    const handleDismiss = async (recId) => {
        try {
            await recommendationAPI.dismissRecommendation(recId);
            setRecommendations(prev => prev.filter(r => r.id !== recId));
        } catch (e) {
            setError(e.message);
        }
    };

    const handleStartLearning = async (recId, skillId) => {
        try {
            await recommendationAPI.startLearningSkill(user.id, skillId);
            await fetchData();
            setRecommendations(prev => prev.filter(r => r.id !== recId));
        } catch (e) {
            setError(e.message);
        }
    };

    const getTypeColor = (type) => {
        switch (type) {
            case 'WEAKNESS_BASED': return 'text-red-700 bg-red-50 border-red-200';
            case 'DEPARTMENT_TRENDING': return 'text-blue-700 bg-blue-50 border-blue-200';
            case 'CHAT_HISTORY_BASED': return 'text-green-700 bg-green-50 border-green-200';
            default: return 'text-gray-700 bg-gray-50 border-gray-200';
        }
    };

    const getTypeLabel = (type) => {
        switch (type) {
            case 'WEAKNESS_BASED': return 'Weakness Area';
            case 'DEPARTMENT_TRENDING': return 'Trending in Dept';
            case 'CHAT_HISTORY_BASED': return 'Based on Questions';
            case 'COMPLEMENTARY': return 'Complementary Skill';
            default: return type;
        }
    };

    if (loading) return <div>Loading recommendations…</div>;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-semibold text-gray-900">Skill Recommendations</h2>
                    <p className="text-sm text-gray-600 mt-1">
                        AI-powered suggestions based on your activity and department trends
                    </p>
                </div>
                <button
                    className="btn-primary"
                    onClick={handleGenerate}
                    disabled={generating}
                >
                    {generating ? 'Analyzing...' : '🔄 Generate New'}
                </button>
            </div>

            {error && (
                <div className="rounded border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-sm">
                    {error}
                </div>
            )}

            {generating && (
                <div className="card">
                    <div className="card-body text-center py-8">
                        <div className="text-lg text-gray-900 mb-2">Analyzing your learning journey...</div>
                        <div className="text-sm text-gray-600">
                            This may take 30-60 seconds as we review your chat history and compare with department trends.
                        </div>
                    </div>
                </div>
            )}

            {/* Recommendations */}
            {!generating && recommendations.length === 0 && (
                <div className="card">
                    <div className="card-body text-center py-8">
                        <div className="text-gray-500">
                            No recommendations yet. Click "Generate New" to get personalized suggestions.
                        </div>
                    </div>
                </div>
            )}

            {!generating && recommendations.length > 0 && (
                <div className="card">
                    <div className="card-header">Recommended for You</div>
                    <div className="card-body space-y-4">
                        {recommendations.map((rec) => (
                            <div key={rec.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3">
                                            <h3 className="text-lg font-semibold text-gray-900">
                                                {rec.skill.name}
                                            </h3>
                                            <span className={`text-xs px-2 py-1 rounded border ${getTypeColor(rec.type)}`}>
                        {getTypeLabel(rec.type)}
                      </span>
                                            <span className="text-xs px-2 py-1 rounded border border-gray-200 bg-gray-50 text-gray-700">
                        {rec.skill.category}
                      </span>
                                        </div>

                                        <p className="text-sm text-gray-600 mt-2">
                                            {rec.skill.description}
                                        </p>

                                        <div className="mt-2 text-sm text-gray-700">
                                            <strong>Why recommended:</strong> {rec.reason}
                                        </div>

                                        <div className="mt-2 flex items-center gap-2 text-sm">
                                            <span className="text-gray-500">Match Score:</span>
                                            <div className="flex-1 max-w-xs h-2 bg-gray-200 rounded">
                                                <div
                                                    className="h-2 bg-accent rounded"
                                                    style={{ width: `${rec.score}%` }}
                                                />
                                            </div>
                                            <span className="font-medium text-gray-900">{Math.round(rec.score)}%</span>
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-2 ml-4">
                                        <button
                                            className="btn-primary text-sm px-3 py-1"
                                            onClick={() => handleStartLearning(rec.id, rec.skill.id)}
                                        >
                                            Start Learning
                                        </button>
                                        <button
                                            className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1"
                                            onClick={() => handleDismiss(rec.id)}
                                        >
                                            Dismiss
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Current Skills */}
            {userSkills.length > 0 && (
                <div className="card">
                    <div className="card-header">Your Skills</div>
                    <div className="card-body">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {userSkills.map((us) => (
                                <div key={us.id} className="border border-gray-200 rounded-lg p-3">
                                    <div className="flex items-start justify-between mb-2">
                                        <div className="text-sm font-medium text-gray-900">
                                            {us.skill.name}
                                        </div>
                                        {us.isWeakArea && (
                                            <span className="text-xs px-2 py-0.5 rounded bg-yellow-50 border border-yellow-200 text-yellow-700">
                        Needs Work
                      </span>
                                        )}
                                    </div>

                                    <div className="text-xs text-gray-500 mb-2">
                                        {us.skill.category} • {us.skill.difficultyLevel}
                                    </div>

                                    <div className="mb-2">
                                        <div className="flex justify-between text-xs text-gray-600 mb-1">
                                            <span>Proficiency</span>
                                            <span>{us.proficiencyLevel}%</span>
                                        </div>
                                        <div className="h-1.5 bg-gray-200 rounded">
                                            <div
                                                className="h-1.5 bg-accent rounded"
                                                style={{ width: `${us.proficiencyLevel}%` }}
                                            />
                                        </div>
                                    </div>

                                    <div className="text-xs text-gray-500">
                                        Practiced {us.timesPracticed} times
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}