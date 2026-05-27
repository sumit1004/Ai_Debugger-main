import { useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "../context/ChatContext";
import HistoryButton from "./HistoryButton";
import HistoryModal from "./HistoryModal/HistoryModal";

function renderAiText(text) {
  return text.split("```").map((chunk, index) => {
    if (index % 2 === 1) {
      return (
        <pre key={index} className="message-code">
          <code>{chunk.trim()}</code>
        </pre>
      );
    }
    return (
      <p key={index} className="message-text">
        {chunk}
      </p>
    );
  });
}

export default function MainDebugger({ user, onLogout }) {
  const {
    messages,
    sourceCode,
    setSourceCode,
    aiLoading,
    saving,
    historyOpen,
    setHistoryOpen,
    sendPrompt,
    startNewChat,
    chatTitle,
    currentChatId
  } = useChat();

  const chatAreaRef = useRef(null);
  const chatEndRef = useRef(null);
  const [chatInput, setChatInput] = useState("");

  const lineNumbers = useMemo(
    () =>
      Array.from({ length: Math.max(12, sourceCode.split("\n").length) }, (_, i) => i + 1),
    [sourceCode]
  );

  // Scroll only inside the AI results panel, not the whole page
  useEffect(() => {
    const container = chatAreaRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [messages, aiLoading]);

  const handleAnalyze = async () => {
    const code = sourceCode.trim();
    if (!code || aiLoading) return;
    const prompt = `Analyze this code/error and provide fixes when needed:\n\n${code}`;
    await sendPrompt(prompt, "Analyze the current source code.");
  };

  const handleAsk = async () => {
    const text = chatInput.trim();
    if (!text || aiLoading) return;
    setChatInput("");
    const prompt = sourceCode.trim()
      ? `Context code:\n${sourceCode}\n\nUser question: ${text}`
      : text;
    await sendPrompt(prompt, text);
  };

  return (
    <div className="main-app">
      <header className="topbar">
        <div className="topbar__left">
          <p className="brand">DEBUG_ENV_v2.0</p>
          <p className="subtle">
            {chatTitle || (currentChatId ? "Active session" : "New session")} ·{" "}
            {user.email || user.displayName}
          </p>
        </div>
        <div className="topbar__right">
          {saving ? <span className="save-indicator">Saving…</span> : null}
          <HistoryButton onClick={() => setHistoryOpen(true)} active={historyOpen} />
          <button type="button" className="btn btn-secondary" onClick={startNewChat}>
            New Chat
          </button>
          <button type="button" className="btn btn-secondary" onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>

      <HistoryModal />

      <div className="workspace">
        <section className="panel panel--source">
          <div className="panel-title">
            Input Source
            {sourceCode.trim() ? <span className="panel-badge">Ready</span> : null}
          </div>
          <div className="editor-wrap">
            <div className="line-numbers">
              {lineNumbers.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </div>
            <textarea
              className="source-input"
              value={sourceCode}
              onChange={(e) => setSourceCode(e.target.value)}
              spellCheck={false}
              placeholder="/* Paste your code or error logs here... */"
            />
          </div>
          <div className="panel-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleAnalyze}
              disabled={aiLoading}
            >
              Analyze Code
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSourceCode("")}
              disabled={aiLoading}
            >
              Clear
            </button>
          </div>
        </section>

        <section className="panel panel--ai">
          <div className="panel-title">
            AI Intelligence
            {aiLoading ? <span className="panel-badge panel-badge--live">LIVE</span> : null}
          </div>
          <div className="chat-area" ref={chatAreaRef}>
            {messages.length === 0 ? (
              <p className="subtle">
                Start by clicking Analyze Code or ask a custom question. Conversations save
                automatically.
              </p>
            ) : (
              messages.map((msg, index) => (
                <article key={index} className={`message-card ${msg.role}`}>
                  <p className="message-role">{msg.role === "ai" ? "AI" : "You"}</p>
                  {msg.role === "ai" ? (
                    renderAiText(msg.text)
                  ) : (
                    <p className="message-text">{msg.text}</p>
                  )}
                </article>
              ))
            )}
            {aiLoading ? <p className="loading">AI is thinking...</p> : null}
            <div ref={chatEndRef} />
          </div>
          <div className="chat-input-wrap">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask AI Assistant..."
              disabled={aiLoading}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAsk();
              }}
            />
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleAsk}
              disabled={aiLoading}
            >
              Send
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
