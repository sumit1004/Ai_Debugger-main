export default function LandingPage({ onOpenAuth }) {
  return (
    <section className="landing">
      <div className="landing-overlay" />
      <div className="landing-content">
        <p className="eyebrow">DEBUG_ENV v2.0</p>
        <h1>Debug faster with AI-powered code analysis</h1>
        <p className="landing-text">
          Paste source code, logs, or stack traces and get clean explanations,
          probable root causes, and fixed snippets in seconds.
        </p>
        <div className="landing-actions">
          <button className="btn btn-primary" onClick={() => onOpenAuth("login")}>
            Login
          </button>
          <button className="btn btn-secondary" onClick={() => onOpenAuth("register")}>
            Register
          </button>
        </div>
      </div>
    </section>
  );
}
