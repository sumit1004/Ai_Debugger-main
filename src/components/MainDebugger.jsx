import { useMemo, useState } from "react";
import { queryGemini } from "../services/gemini";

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
  const [sourceCode, setSourceCode] = useState(`#include <stdio.h>
int main() {
  int a, b, sum;
  printf("Enter first number: ");
  scanf("%d", &a);
  printf("Enter second number: ");
  scanf("%d", &b);
  sum = a + b;
  printf("Sum = %d\\n", sum);
  return 0;
}`);
  const [chatInput, setChatInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [history, setHistory] = useState([]);

  const lineNumbers = useMemo(
    () => Array.from({ length: Math.max(12, sourceCode.split("\n").length) }, (_, i) => i + 1),
    [sourceCode]
  );

  const sendPrompt = async (prompt, shownText) => {
    const userMessage = { role: "user", text: shownText };
    const nextMessages = [...messages, userMessage];
    const nextHistory = [...history, { role: "user", parts: [{ text: prompt }] }];
    setMessages(nextMessages);
    setHistory(nextHistory);
    setLoading(true);

    try {
      const aiText = await queryGemini(nextHistory);
      setMessages((prev) => [...prev, { role: "ai", text: aiText }]);
      setHistory((prev) => [...prev, { role: "model", parts: [{ text: aiText }] }]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { role: "ai", text: `Error: ${error.message}\nCheck API setup and try again.` }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async () => {
    const code = sourceCode.trim();
    if (!code) return;
    const prompt = `Analyze this code/error and provide fixes when needed:\n\n${code}`;
    await sendPrompt(prompt, "Analyze the current source code.");
  };

  const handleAsk = async () => {
    const text = chatInput.trim();
    if (!text) return;
    setChatInput("");
    const prompt = sourceCode.trim()
      ? `Context code:\n${sourceCode}\n\nUser question: ${text}`
      : text;
    await sendPrompt(prompt, text);
  };

  return (
    <div className="main-app">
      <header className="topbar">
        <div>
          <p className="brand">DEBUG_ENV_v2.0</p>
          <p className="subtle">Signed in as {user.email || user.displayName}</p>
        </div>
        <button className="btn btn-secondary" onClick={onLogout}>
          Logout
        </button>
      </header>

      <div className="workspace">
        <section className="panel">
          <div className="panel-title">Input Source</div>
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
            />
          </div>
          <div className="panel-actions">
            <button className="btn btn-primary" onClick={handleAnalyze} disabled={loading}>
              Analyze Code
            </button>
            <button className="btn btn-secondary" onClick={() => setSourceCode("")}>
              Clear
            </button>
          </div>
        </section>

        <section className="panel">
          <div className="panel-title">AI Intelligence</div>
          <div className="chat-area">
            {messages.length === 0 ? (
              <p className="subtle">Start by clicking Analyze Code or ask a custom question.</p>
            ) : (
              messages.map((msg, index) => (
                <article key={index} className={`message-card ${msg.role}`}>
                  <p className="message-role">{msg.role === "ai" ? "AI" : "You"}</p>
                  {msg.role === "ai" ? renderAiText(msg.text) : <p className="message-text">{msg.text}</p>}
                </article>
              ))
            )}
            {loading ? <p className="loading">AI is thinking...</p> : null}
          </div>
          <div className="chat-input-wrap">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask AI Assistant..."
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAsk();
              }}
            />
            <button className="btn btn-primary" onClick={handleAsk} disabled={loading}>
              Send
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
