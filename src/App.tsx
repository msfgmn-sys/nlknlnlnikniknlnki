import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChatComposer } from './components/ChatComposer';
import { ChatHeader } from './components/ChatHeader';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MessageList } from './components/MessageList';
import { StaticAccessModal } from './components/StaticAccessModal';
import { WelcomeScreen } from './components/WelcomeScreen';
import { ChatConnectionError, streamMoodyResponse } from './services/chatClient';
import {
  appendStreamChunk,
  ChatMessage,
  clearSavedMessages,
  createChatMessage,
  finalizeAssistantMessage,
  loadSavedMessages,
  loadSavedToken,
  saveMessages,
  saveToken,
} from './utils/chatHelpers';

function getSafeStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function MoodyChatWorkspace() {
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    loadSavedMessages(getSafeStorage())
  );
  const [inputValue, setInputValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);
  const [needsStaticSetup, setNeedsStaticSetup] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);

  useEffect(() => {
    messagesRef.current = messages;
    if (!isStreaming) {
      saveMessages(getSafeStorage(), messages);
    }
  }, [messages, isStreaming]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const runStreamForMessages = useCallback(async (conversationHistory: ChatMessage[]) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const assistantMsg = createChatMessage('assistant', '', { isStreaming: true });
    const withAssistant = [...conversationHistory, assistantMsg];
    setMessages(withAssistant);
    setIsStreaming(true);

    try {
      await streamMoodyResponse({
        messages: conversationHistory,
        signal: controller.signal,
        onChunk: (chunkText) => {
          setMessages((prev) => appendStreamChunk(prev, assistantMsg.id, chunkText));
        },
      });
      setNeedsStaticSetup(false);
      setMessages((prev) => finalizeAssistantMessage(prev, assistantMsg.id));
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setMessages((prev) => finalizeAssistantMessage(prev, assistantMsg.id));
        return;
      }

      if (err instanceof ChatConnectionError) {
        if (err.needsSetup) {
          setNeedsStaticSetup(true);
          setIsSetupModalOpen(true);
        }
        setMessages((prev) => finalizeAssistantMessage(prev, assistantMsg.id, err.message));
      } else {
        setMessages((prev) =>
          finalizeAssistantMessage(
            prev,
            assistantMsg.id,
            'تعذر الاتصال حالياً. يرجى التحقق من اتصالك بالإنترنت والمحاولة مجدداً.'
          )
        );
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsStreaming(false);
    }
  }, []);

  const handleSendText = useCallback(
    (rawText: string) => {
      const clean = rawText.trim();
      if (!clean || isStreaming) {
        return;
      }
      const userMsg = createChatMessage('user', clean);
      const nextHistory = [
        ...messagesRef.current.filter((m) => !m.isError),
        userMsg,
      ];
      setInputValue('');
      void runStreamForMessages(nextHistory);
    },
    [isStreaming, runStreamForMessages]
  );

  const handleStopStreaming = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const handleNewChat = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
    setInputValue('');
    setMessages([]);
    clearSavedMessages(getSafeStorage());
  }, []);

  const handleRetryLast = useCallback(() => {
    if (isStreaming) {
      return;
    }
    const cleanHistory = messagesRef.current.filter((m) => !m.isError);
    if (cleanHistory.length === 0) {
      return;
    }
    const lastUserIndex = [...cleanHistory]
      .reverse()
      .findIndex((m) => m.role === 'user');
    if (lastUserIndex === -1) {
      return;
    }
    const cutIndex = cleanHistory.length - 1 - lastUserIndex;
    const retryHistory = cleanHistory.slice(0, cutIndex + 1);
    void runStreamForMessages(retryHistory);
  }, [isStreaming, runStreamForMessages]);

  const handleSaveStaticToken = useCallback(
    (token: string) => {
      saveToken(getSafeStorage(), token);
      setIsSetupModalOpen(false);
      setNeedsStaticSetup(false);
      if (messagesRef.current.some((m) => m.isError)) {
        handleRetryLast();
      }
    },
    [handleRetryLast]
  );

  return (
    <div className="h-[100dvh] flex flex-col bg-white text-zinc-900 overflow-x-hidden">
      <ChatHeader onNewChat={handleNewChat} hasMessages={messages.length > 0} />

      <main className="flex-1 overflow-y-auto chat-scroll flex flex-col">
        {messages.length === 0 ? (
          <WelcomeScreen
            onSelectPrompt={handleSendText}
            disabled={isStreaming}
          />
        ) : (
          <MessageList
            messages={messages}
            onRetryLast={handleRetryLast}
            onOpenStaticSetup={() => setIsSetupModalOpen(true)}
            showStaticSetupButton={needsStaticSetup}
          />
        )}
      </main>

      <ChatComposer
        value={inputValue}
        onChange={setInputValue}
        onSubmit={() => handleSendText(inputValue)}
        onStop={handleStopStreaming}
        isStreaming={isStreaming}
      />

      <StaticAccessModal
        isOpen={isSetupModalOpen}
        initialToken={loadSavedToken(getSafeStorage())}
        onSave={handleSaveStaticToken}
        onClose={() => setIsSetupModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MoodyChatWorkspace />
    </ErrorBoundary>
  );
}
