import { useState, useRef, useEffect } from 'react';
import { useChatStore } from '@/stores/chat';
import { useStyleStore } from '@/stores/style';
import { ApiKeyModal } from './ApiKeyModal';

const themeClasses = {
  dark: {
    container: 'bg-gray-850',
    header: 'border-gray-700',
    headerText: 'text-gray-300',
    headerButton: 'text-gray-500 hover:text-gray-300',
    placeholder: 'text-gray-500',
    placeholderHint: 'text-gray-600',
    userBubble: 'bg-blue-600 text-white',
    assistantBubble: 'bg-gray-700 text-gray-100',
    loadingBubble: 'bg-gray-700 text-gray-400',
    input: 'bg-gray-700 border-gray-600 text-white placeholder-gray-400',
    inputBorder: 'border-gray-700',
  },
  light: {
    container: 'bg-gray-50',
    header: 'border-gray-200',
    headerText: 'text-gray-700',
    headerButton: 'text-gray-500 hover:text-gray-700',
    placeholder: 'text-gray-400',
    placeholderHint: 'text-gray-500',
    userBubble: 'bg-blue-500 text-white',
    assistantBubble: 'bg-white text-gray-800 border border-gray-200',
    loadingBubble: 'bg-white text-gray-500 border border-gray-200',
    input: 'bg-white border-gray-300 text-gray-900 placeholder-gray-400',
    inputBorder: 'border-gray-200',
  },
};

export function ChatPanel() {
  const uiTheme = useStyleStore((state) => state.uiTheme);
  const theme = themeClasses[uiTheme];
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const messages = useChatStore((state) => state.messages);
  const isLoading = useChatStore((state) => state.isLoading);
  const error = useChatStore((state) => state.error);
  const apiKey = useChatStore((state) => state.apiKey);
  const showApiKeyModal = useChatStore((state) => state.showApiKeyModal);
  const sendUserMessage = useChatStore((state) => state.sendUserMessage);
  const setShowApiKeyModal = useChatStore((state) => state.setShowApiKeyModal);
  const clearError = useChatStore((state) => state.clearError);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const message = input.trim();
    setInput('');
    await sendUserMessage(message);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <>
      <div className={`flex flex-col h-full ${theme.container}`}>
        {/* Header */}
        <div className={`flex items-center justify-between px-3 py-2 border-b ${theme.header}`}>
          <span className={`text-sm font-medium ${theme.headerText}`}>Chat with Claude</span>
          <button
            onClick={() => setShowApiKeyModal(true)}
            className={`text-xs ${theme.headerButton} transition-colors`}
          >
            {apiKey ? 'Change API Key' : 'Set API Key'}
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {messages.length === 0 && (
            <div className={`${theme.placeholder} text-sm text-center py-8`}>
              <p>Ask Claude about your molecule or request changes.</p>
              <p className={`mt-2 text-xs ${theme.placeholderHint}`}>
                Examples: "What atoms are in this molecule?" or "Delete all hydrogen atoms"
              </p>
            </div>
          )}

          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                  msg.role === 'user' ? theme.userBubble : theme.assistantBubble
                }`}
              >
                <pre className="whitespace-pre-wrap font-sans">{msg.content}</pre>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-start">
              <div className={`${theme.loadingBubble} rounded-lg px-3 py-2 text-sm`}>
                <span className="inline-flex items-center gap-1">
                  <span className="animate-pulse">Thinking</span>
                  <span className="animate-bounce">...</span>
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-900/50 border border-red-700 rounded-lg px-3 py-2 text-sm text-red-200">
              <div className="flex items-center justify-between">
                <span>{error}</span>
                <button
                  onClick={clearError}
                  className="text-red-400 hover:text-red-200 ml-2"
                >
                  ×
                </button>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className={`p-3 border-t ${theme.inputBorder}`}>
          <div className="flex gap-2">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={apiKey ? "Ask about the molecule..." : "Set API key to start chatting..."}
              disabled={isLoading || !apiKey}
              rows={1}
              className={`flex-1 ${theme.input} border rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:border-blue-500 disabled:opacity-50`}
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading || !apiKey}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Send
            </button>
          </div>
        </form>
      </div>

      {showApiKeyModal && <ApiKeyModal />}
    </>
  );
}
