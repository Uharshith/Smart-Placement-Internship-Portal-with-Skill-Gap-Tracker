import { useEffect, useState } from 'react';
import { KeyRound, LogOut, Sparkles, X } from 'lucide-react';
import {
  api,
  getStoredGeminiKey,
  getStoredToken,
  setStoredGeminiKey,
  setStoredToken,
} from './api';
import { AuthView } from './components/AuthView';
import { StudentPortal } from './components/StudentPortal';
import { RecruiterPortal } from './components/RecruiterPortal';
import { AdminPortal } from './components/AdminPortal';
import { AiChatWidget } from './components/AiChatWidget';
import { ThemeToggle } from './components/ThemeToggle';
import type { AuthResponse, Role, UserSummary } from './types';

// Drives the colour theme in index.css: student = blue, recruiter = emerald, admin = violet.
const ROLE_THEME: Record<Role, 'student' | 'recruiter' | 'admin'> = {
  ROLE_STUDENT: 'student',
  ROLE_RECRUITER: 'recruiter',
  ROLE_ADMIN: 'admin',
};

export function App() {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [checking, setChecking] = useState(true);
  const [aiStatus, setAiStatus] = useState({
    geminiConfigured: false,
    geminiModel: 'gemini-2.5-flash',
  });
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [geminiKeyInput, setGeminiKeyInput] = useState(() => getStoredGeminiKey());

  useEffect(() => {
    api.health().then(setAiStatus).catch(() => {});
    const token = getStoredToken();
    if (!token) {
      setChecking(false);
      return;
    }
    api
      .me()
      .then(setUser)
      .catch(() => setStoredToken(null))
      .finally(() => setChecking(false));
  }, []);

  function handleAuthSuccess(auth: AuthResponse) {
    setStoredToken(auth.token);
    setUser(auth.user);
  }

  function handleLogout() {
    setStoredToken(null);
    setUser(null);
  }

  function saveGeminiKey() {
    setStoredGeminiKey(geminiKeyInput);
    setShowKeyModal(false);
  }

  if (checking) {
    return (
      <div className="app-shell">
        <div className="app-loading">
          <span className="loading-spinner" />
          Loading SkillBridge AI...
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthView onSuccess={handleAuthSuccess} />;
  }

  const roleLabel =
    user.role === 'ROLE_STUDENT'
      ? `Student Portal${user.collegeName ? ` · ${user.collegeName}` : ''}`
      : user.role === 'ROLE_RECRUITER'
        ? `Company Portal${user.companyName ? ` · ${user.companyName}` : ''}`
        : `College T&P Portal${user.collegeName ? ` · ${user.collegeName}` : ''}`;

  const hasRuntimeKey = Boolean(getStoredGeminiKey());
  const geminiActive = aiStatus.geminiConfigured || hasRuntimeKey;

  return (
    <div className="app-shell" data-role={ROLE_THEME[user.role]}>
      <header className="app-header">
        <div className="app-header-inner">
          <div className="app-brand">
            <div className="app-brand-mark">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="app-brand-name">SkillBridge AI</div>
              <div className="app-brand-role">{roleLabel}</div>
            </div>
          </div>

          <div className="app-header-actions">
            <ThemeToggle />

            <button
              onClick={() => setShowKeyModal(true)}
              className={`ai-key-button ${
                geminiActive ? 'ai-key-button--active' : 'ai-key-button--missing'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {geminiActive ? `Gemini (${aiStatus.geminiModel})` : 'Set Gemini key'}
              </span>
            </button>

            <div className="app-user hidden lg:block">
              <div className="app-user-name">{user.fullName}</div>
              <div className="app-user-email">{user.email}</div>
            </div>

            <button onClick={handleLogout} className="app-signout">
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
        {user.role === 'ROLE_STUDENT' && <StudentPortal />}
        {user.role === 'ROLE_RECRUITER' && <RecruiterPortal user={user} />}
        {user.role === 'ROLE_ADMIN' && <AdminPortal />}
      </main>

      {/* Spring AI doubt assistant */}
      <AiChatWidget />

      {/* Gemini API key dialog */}
      {showKeyModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">
                <Sparkles className="w-5 h-5" />
                Configure Google Gemini key
              </h3>
              <button
                onClick={() => setShowKeyModal(false)}
                className="modal-close"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="modal-text">
              One Gemini API key powers the whole portal through Spring AI (
              {aiStatus.geminiModel}): skill-gap analysis, learning paths, YouTube channel
              suggestions and the AI doubt chatbot.
            </p>

            <input
              type="password"
              value={geminiKeyInput}
              onChange={(e) => setGeminiKeyInput(e.target.value)}
              placeholder="Paste your Gemini API key (AIza...)"
              className="field-input"
              aria-label="Gemini API key"
            />

            <div className="modal-actions">
              <button
                onClick={() => {
                  setGeminiKeyInput('');
                  setStoredGeminiKey('');
                  setShowKeyModal(false);
                }}
                className="btn-secondary"
              >
                Clear key
              </button>
              <button onClick={saveGeminiKey} className="btn-primary">
                Save key
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
