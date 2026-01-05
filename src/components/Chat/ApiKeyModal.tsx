import { useState } from 'react';
import { useChatStore } from '@/stores/chat';

export function ApiKeyModal() {
  const [key, setKey] = useState('');
  const setApiKey = useChatStore((state) => state.setApiKey);
  const setShowApiKeyModal = useChatStore((state) => state.setShowApiKeyModal);
  const currentKey = useChatStore((state) => state.apiKey);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (key.trim()) {
      setApiKey(key.trim());
    }
  };

  const handleClose = () => {
    setShowApiKeyModal(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md mx-4 shadow-xl">
        <h2 className="text-lg font-semibold text-white mb-2">
          {currentKey ? 'Update API Key' : 'Enter API Key'}
        </h2>
        <p className="text-sm text-gray-400 mb-4">
          Enter your Anthropic API key to enable chat with Claude.
          Your key is stored locally in your browser.
        </p>

        <form onSubmit={handleSubmit}>
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="sk-ant-..."
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 mb-4"
            autoFocus
          />

          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!key.trim()}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Save Key
            </button>
          </div>
        </form>

        <p className="text-xs text-gray-500 mt-4">
          Get your API key from{' '}
          <a
            href="https://console.anthropic.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-400 hover:text-blue-300"
          >
            console.anthropic.com
          </a>
        </p>
      </div>
    </div>
  );
}
