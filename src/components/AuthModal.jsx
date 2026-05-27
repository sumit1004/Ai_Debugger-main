import { useState } from "react";

export default function AuthModal({
  mode,
  onClose,
  onSubmit,
  onModeChange,
  onGoogle,
  onGithub,
  loading,
  error
}) {
  const isLogin = mode === "login";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = (event) => {
    event.preventDefault();
    onSubmit(email, password);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isLogin ? "Login" : "Register"}</h2>
          <button className="icon-btn" onClick={onClose}>
            x
          </button>
        </div>

        <form className="auth-form" onSubmit={submit}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            required
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            minLength={6}
            required
          />

          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? "Please wait..." : isLogin ? "Login" : "Create account"}
          </button>
        </form>

        <div className="social-login">
          <button className="btn btn-social" onClick={onGoogle} disabled={loading}>
            Continue with Google
          </button>
          <button className="btn btn-social" onClick={onGithub} disabled={loading}>
            Continue with GitHub
          </button>
        </div>

        {error ? <p className="form-error">{error}</p> : null}

        <p className="switch-mode">
          {isLogin ? "New here?" : "Already registered?"}{" "}
          <button className="text-btn" onClick={() => onModeChange(isLogin ? "register" : "login")}>
            {isLogin ? "Create account" : "Login"}
          </button>
        </p>
      </div>
    </div>
  );
}
