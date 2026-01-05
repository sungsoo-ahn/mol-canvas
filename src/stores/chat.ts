import { create } from 'zustand';
import Anthropic from '@anthropic-ai/sdk';
import { createClient, sendMessage, ChatMessage } from '@/llm/client';

interface ChatState {
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  apiKey: string | null;
  client: Anthropic | null;
  showApiKeyModal: boolean;

  // Actions
  setApiKey: (key: string) => void;
  clearApiKey: () => void;
  setShowApiKeyModal: (show: boolean) => void;
  sendUserMessage: (content: string) => Promise<void>;
  clearMessages: () => void;
  clearError: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  isLoading: false,
  error: null,
  apiKey: localStorage.getItem('molcanvas_api_key'),
  client: localStorage.getItem('molcanvas_api_key')
    ? createClient(localStorage.getItem('molcanvas_api_key')!)
    : null,
  showApiKeyModal: false,

  setApiKey: (key: string) => {
    localStorage.setItem('molcanvas_api_key', key);
    set({
      apiKey: key,
      client: createClient(key),
      showApiKeyModal: false,
      error: null,
    });
  },

  clearApiKey: () => {
    localStorage.removeItem('molcanvas_api_key');
    set({
      apiKey: null,
      client: null,
      messages: [],
    });
  },

  setShowApiKeyModal: (show: boolean) => set({ showApiKeyModal: show }),

  sendUserMessage: async (content: string) => {
    const { client, messages } = get();

    if (!client) {
      set({ showApiKeyModal: true });
      return;
    }

    // Add user message
    const newMessages: ChatMessage[] = [...messages, { role: 'user', content }];
    set({ messages: newMessages, isLoading: true, error: null });

    try {
      const response = await sendMessage(client, newMessages);

      set({
        messages: [...newMessages, { role: 'assistant', content: response }],
        isLoading: false,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to send message';

      // Check for auth errors
      if (errorMessage.includes('401') || errorMessage.includes('invalid_api_key')) {
        set({
          error: 'Invalid API key. Please check your key and try again.',
          isLoading: false,
          showApiKeyModal: true,
        });
      } else {
        set({
          error: errorMessage,
          isLoading: false,
        });
      }
    }
  },

  clearMessages: () => set({ messages: [] }),
  clearError: () => set({ error: null }),
}));
