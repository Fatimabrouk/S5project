import React from 'react';
import ReactMarkdown from 'react-markdown';
import { MessageSquare, Maximize2 } from 'lucide-react';

const ChatSection = ({ 
  chatMessages, 
  chatInput, 
  setChatInput, 
  sendMessage, 
  sendingMessage, 
  handleKeyPress, 
  onExpand,
  showSuggestions,
  setShowSuggestions,
  suggestions
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-blue-50 rounded-lg">
            <MessageSquare className="w-4 h-4 text-blue-600" />
          </div>
          <h3 className="font-semibold text-base text-slate-800">AI Assistant</h3>
        </div>
        <button
          onClick={onExpand}
          className="p-1.5 hover:bg-blue-50 rounded-lg transition-colors"
          title="Expand"
        >
          <Maximize2 className="w-4 h-4 text-blue-600" />
        </button>
      </div>

      <div className="flex-1 overflow-hidden mb-3">
        <div className="h-full overflow-y-auto space-y-3 pr-2">
          {chatMessages.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-slate-500 text-sm">Start a conversation...</p>
            </div>
          ) : (
            chatMessages.slice(-3).map((msg) => (
              <div key={msg.id} className="space-y-2">
                <div className="flex justify-end">
                  <div className="bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 max-w-[85%]">
                    <p className="text-xs text-slate-800">{msg.userMessage}</p>
                  </div>
                </div>
                {msg.botResponse && (
                  <div className="flex justify-start">
                    <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 max-w-[85%]">
                      <div className="text-xs text-slate-700 prose prose-xs max-w-none">
                        <ReactMarkdown>{msg.botResponse}</ReactMarkdown>
                      </div>
                      {msg.pointsEarned > 0 && (
                        <p className="text-xs text-emerald-600 mt-1">+{msg.pointsEarned} pts</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <div className="flex gap-2 pt-2 border-t border-slate-200">
        <div className="relative flex-1">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask about your emails, meetings, or work..."
            disabled={sendingMessage}
            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50"
            onFocus={() => setShowSuggestions(true)}
          />

          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute bottom-full mb-2 w-full bg-white border border-slate-200 rounded-lg shadow-lg z-10">
              <div className="p-2 border-b border-slate-200">
                <p className="text-xs font-medium text-slate-600">Try asking:</p>
              </div>
              <div className="max-h-40 overflow-y-auto">
                {suggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      setChatInput(suggestion);
                      setShowSuggestions(false);
                    }}
                    className="w-full text-left p-2 text-xs text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors border-b border-slate-100 last:border-0"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          onClick={sendMessage}
          disabled={sendingMessage}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 rounded-lg text-xs font-medium text-white transition-colors"
        >
          {sendingMessage ? '...' : 'Send'}
        </button>
      </div>
    </div>
  );
};

export default ChatSection;