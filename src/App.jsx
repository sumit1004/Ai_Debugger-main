import { useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut
} from "firebase/auth";
import AuthModal from "./components/AuthModal";
import LandingPage from "./components/LandingPage";
import MainDebugger from "./components/MainDebugger";
import { ChatProvider } from "./context/ChatContext";
import { auth, githubProvider, googleProvider } from "./firebase";

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState("login");
  const [formLoading, setFormLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (loggedInUser) => {
      setUser(loggedInUser);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  const openAuth = (nextMode) => {
    setError("");
    setMode(nextMode);
    setModalOpen(true);
  };

  const handleAuth = async (email, password) => {
    setError("");
    setFormLoading(true);
    try {
      if (mode === "login") {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const loginWithProvider = async (provider) => {
    setError("");
    setFormLoading(true);
    try {
      await signInWithPopup(auth, provider);
      setModalOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  if (authLoading) {
    return <div className="loading-screen">Loading...</div>;
  }

  if (user) {
    return (
      <ChatProvider user={user}>
        <MainDebugger user={user} onLogout={() => signOut(auth)} />
      </ChatProvider>
    );
  }

  return (
    <>
      <LandingPage onOpenAuth={openAuth} />
      {modalOpen ? (
        <AuthModal
          mode={mode}
          onClose={() => setModalOpen(false)}
          onSubmit={handleAuth}
          onModeChange={setMode}
          onGoogle={() => loginWithProvider(googleProvider)}
          onGithub={() => loginWithProvider(githubProvider)}
          loading={formLoading}
          error={error}
        />
      ) : null}
    </>
  );
}
