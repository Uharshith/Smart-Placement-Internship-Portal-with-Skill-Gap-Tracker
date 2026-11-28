import { useState, type FormEvent } from 'react';
import {
  Bot,
  MessageSquare,
  Send,
  Sparkles,
  X,
  Minimize2,
} from 'lucide-react';
import { api } from '../api';
import type { ChatMessageTurn } from '../types';

const QUICK_PROMPTS = [
  'How do I improve my ATS score above 85?',
  'Suggest YouTube channels for Docker & System Design',
  'How should I prepare for placement interviews?',
];

export function AiChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [modelBadge, setModelBadge] = useState('Spring AI · Gemini');

  const [messages, setMessages] = useState<ChatMessageTurn[]>([
    {
      role: 'assistant',
      content:
        'Hi! I am SkillBridge Copilot powered by Spring AI + Google Gemini. Ask me any doubt about your ATS score, skill gaps, learning resources, or placement prep!',
    },
  ]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();

    if (!trimmed || sending) return;

    const nextHistory: ChatMessageTurn[] = [
      ...messages,
      { role: 'user', content: trimmed },
    ];

    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await api.askAiChat(trimmed, nextHistory);

      setModelBadge(res.modelUsed);

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: res.reply },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            err instanceof Error
              ? err.message
              : 'Unable to reach AI assistant right now.',
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="ai-chat-launcher"
      >
        <span className="ai-chat-launcher-icon">
          <MessageSquare />
        </span>

        <span>Ask SkillBridge AI</span>

        <span className="ai-chat-launcher-sparkle">
          <Sparkles />
        </span>
      </button>
    );
  }

  return (
    <div className="ai-chat-window">

      {/* Header */}
      <div className="ai-chat-header">
        <div className="ai-chat-header-info">
          <div className="ai-chat-avatar">
            <Bot />
            <span className="ai-chat-online-dot" />
          </div>

          <div className="ai-chat-header-text">
            <h3>SkillBridge AI Copilot</h3>

            <div className="ai-chat-model">
              <Sparkles />
              <span>{modelBadge}</span>
            </div>
          </div>
        </div>

        <div className="ai-chat-header-actions">
          <button
            onClick={() => setOpen(false)}
            title="Minimize"
            aria-label="Minimize chat"
            className="ai-chat-header-button"
          >
            <Minimize2 />
          </button>

          <button
            onClick={() => setOpen(false)}
            title="Close"
            aria-label="Close chat"
            className="ai-chat-header-button"
          >
            <X />
          </button>
        </div>
      </div>

      {/* Welcome Banner */}
      <div className="ai-chat-welcome">
        <div className="ai-chat-welcome-icon">
          <Sparkles />
        </div>

        <div>
          <h4>Your placement assistant</h4>
          <p>Ask questions and get help with your career preparation.</p>
        </div>
      </div>

      {/* Messages */}
      <div className="ai-chat-messages">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`ai-chat-message-row ${
              msg.role === 'user'
                ? 'ai-chat-message-row--user'
                : 'ai-chat-message-row--assistant'
            }`}
          >
            {msg.role === 'assistant' && (
              <div className="ai-chat-message-avatar">
                <Bot />
              </div>
            )}

            <div
              className={`ai-chat-message ${
                msg.role === 'user'
                  ? 'ai-chat-message--user'
                  : 'ai-chat-message--assistant'
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {sending && (
          <div className="ai-chat-message-row ai-chat-message-row--assistant">
            <div className="ai-chat-message-avatar">
              <Bot />
            </div>

            <div className="ai-chat-thinking">
              <span />
              <span />
              <span />
              <small>Gemini is thinking...</small>
            </div>
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="ai-chat-quick-section">
        <div className="ai-chat-quick-heading">
          <Sparkles />
          <span>Try asking</span>
        </div>

        <div className="ai-chat-quick-prompts">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              disabled={sending}
              className="ai-chat-quick-button"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="ai-chat-input-area"
      >
        <div className="ai-chat-input-wrapper">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask any placement or coding doubt..."
            disabled={sending}
            aria-label="Ask the AI assistant"
          />

          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="ai-chat-send-button"
            aria-label="Send message"
          >
            <Send />
          </button>
        </div>

        <p className="ai-chat-input-hint">
          Powered by Spring AI and Google Gemini
        </p>
      </form>
    </div>
  );
}