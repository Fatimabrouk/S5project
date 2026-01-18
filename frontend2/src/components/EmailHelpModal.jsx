import React, { useState } from 'react';
import { X, MessageSquare, Target, FileText, ChevronRight, Send, Sparkles, AlertCircle, Calendar, Users, Clock } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export default function EmailHelpModal({ email, onClose, onAskQuestion }) {
    const [helpData, setHelpData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [selectedQuestion, setSelectedQuestion] = useState('');
    const [customQuestion, setCustomQuestion] = useState('');

    const getEmailHelp = async () => {
        if (!email || loading) return;

        setLoading(true);
        try {
            const data = await chatAPI.getEmailHelp({
                userId: email.userId, // You'll need to pass userId from parent
                emailContent: email.content || email.subject,
                emailSubject: email.subject,
                sender: email.sender,
                isUrgent: email.isUrgent || false
            });
            setHelpData(data);
        } catch (error) {
            console.error('Error getting email help:', error);
            alert('Failed to get AI analysis: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleAskQuestion = (question) => {
        if (onAskQuestion && question) {
            onAskQuestion(question);
            onClose();
        }
    };

    // Initialize help data when modal opens
    React.useEffect(() => {
        getEmailHelp();
    }, []);

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                <div className="bg-white border border-slate-200 rounded-2xl p-8">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg">
                                <Sparkles className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-slate-800">AI Email Assistant</h2>
                                <p className="text-slate-600">Analysis for: {email.subject}</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                            <X className="w-5 h-5 text-slate-600" />
                        </button>
                    </div>

                    <div className="grid grid-cols-3 gap-6 mb-8">
                        <div className="col-span-2 space-y-6">
                            {/* Summary Section */}
                            <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <MessageSquare className="w-5 h-5 text-blue-600" />
                                    <h3 className="text-lg font-bold text-blue-800">Email Summary</h3>
                                </div>
                                {loading ? (
                                    <div className="animate-pulse space-y-2">
                                        <div className="h-4 bg-blue-200 rounded"></div>
                                        <div className="h-4 bg-blue-200 rounded w-5/6"></div>
                                        <div className="h-4 bg-blue-200 rounded w-4/6"></div>
                                    </div>
                                ) : helpData ? (
                                    <div className="prose prose-blue max-w-none">
                                        <ReactMarkdown>{helpData.summary}</ReactMarkdown>
                                    </div>
                                ) : (
                                    <p className="text-blue-700">Could not generate summary</p>
                                )}
                            </div>

                            {/* Action Plan */}
                            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <Target className="w-5 h-5 text-emerald-600" />
                                    <h3 className="text-lg font-bold text-emerald-800">Recommended Actions</h3>
                                </div>
                                {loading ? (
                                    <div className="animate-pulse space-y-3">
                                        <div className="h-3 bg-emerald-200 rounded"></div>
                                        <div className="h-3 bg-emerald-200 rounded w-11/12"></div>
                                        <div className="h-3 bg-emerald-200 rounded w-10/12"></div>
                                    </div>
                                ) : helpData ? (
                                    <div className="space-y-2">
                                        {helpData.actionPlan.split('•').map((action, idx) => (
                                            action.trim() && (
                                                <div key={idx} className="flex items-start gap-2">
                                                    <ChevronRight className="w-4 h-4 text-emerald-500 mt-1 flex-shrink-0" />
                                                    <span className="text-emerald-700">{action.trim()}</span>
                                                </div>
                                            )
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-emerald-700">No action plan available</p>
                                )}
                            </div>
                        </div>

                        {/* Questions Panel */}
                        <div className="space-y-6">
                            <div className="bg-gradient-to-b from-indigo-50 to-white border border-indigo-200 rounded-xl p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <MessageSquare className="w-5 h-5 text-indigo-600" />
                                    <h3 className="text-lg font-bold text-indigo-800">Ask About This</h3>
                                </div>

                                {loading ? (
                                    <div className="space-y-3">
                                        <div className="h-10 bg-indigo-100 rounded animate-pulse"></div>
                                        <div className="h-10 bg-indigo-100 rounded animate-pulse"></div>
                                        <div className="h-10 bg-indigo-100 rounded animate-pulse"></div>
                                    </div>
                                ) : helpData && helpData.suggestedQuestions ? (
                                    <div className="space-y-3">
                                        {helpData.suggestedQuestions.map((question, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => handleAskQuestion(question)}
                                                className="w-full text-left p-3 bg-white hover:bg-indigo-50 border border-indigo-100 rounded-lg transition-colors group"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <div className="p-1 bg-indigo-100 rounded">
                                                        <MessageSquare className="w-3 h-3 text-indigo-600" />
                                                    </div>
                                                    <span className="text-sm text-slate-700 group-hover:text-indigo-700">
                                                        {question}
                                                    </span>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-slate-500 text-sm">No suggested questions available</p>
                                )}

                                {/* Custom Question Input */}
                                <div className="mt-6 pt-4 border-t border-indigo-100">
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={customQuestion}
                                            onChange={(e) => setCustomQuestion(e.target.value)}
                                            placeholder="Ask your own question..."
                                            className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                            onKeyPress={(e) => {
                                                if (e.key === 'Enter' && customQuestion.trim()) {
                                                    handleAskQuestion(customQuestion);
                                                }
                                            }}
                                        />
                                        <button
                                            onClick={() => customQuestion.trim() && handleAskQuestion(customQuestion)}
                                            disabled={!customQuestion.trim()}
                                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 rounded-lg text-white font-medium transition-colors flex items-center gap-2"
                                        >
                                            <Send className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Relevant Procedures */}
                            {helpData && helpData.relevantProcedures && helpData.relevantProcedures.length > 0 && (
                                <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                                    <div className="flex items-center gap-2 mb-4">
                                        <FileText className="w-5 h-5 text-slate-600" />
                                        <h3 className="text-lg font-bold text-slate-800">Relevant Procedures</h3>
                                    </div>
                                    <div className="space-y-3">
                                        {helpData.relevantProcedures.map((procedure, idx) => (
                                            <div key={idx} className="bg-white/50 border border-slate-200 rounded-lg p-3">
                                                <h4 className="font-semibold text-sm text-slate-800 mb-1">
                                                    {procedure.title}
                                                </h4>
                                                <p className="text-xs text-slate-600 mb-2">{procedure.reference}</p>
                                                <p className="text-xs text-slate-500">{procedure.relevance}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="pt-6 border-t border-slate-200">
                        <h3 className="text-lg font-bold text-slate-800 mb-4">Quick Actions</h3>
                        <div className="flex gap-3">
                            <button
                                onClick={() => handleAskQuestion('What are the technical requirements for this task?')}
                                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors"
                            >
                                <Target className="w-4 h-4 text-slate-600" />
                                <span className="font-medium text-slate-700">Technical Requirements</span>
                            </button>
                            <button
                                onClick={() => handleAskQuestion('What internal policies apply to this situation?')}
                                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors"
                            >
                                <FileText className="w-4 h-4 text-slate-600" />
                                <span className="font-medium text-slate-700">Company Policies</span>
                            </button>
                            <button
                                onClick={() => handleAskQuestion('Who should I contact about this?')}
                                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors"
                            >
                                <Users className="w-4 h-4 text-slate-600" />
                                <span className="font-medium text-slate-700">Contacts</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}