import { ReactNode, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  auth,
  googleProvider,
  isAuthorizedAdmin,
  isFirebaseConfigured,
} from '../../lib/firebase';

interface AdminAuthContext {
  user: User;
  onSignOut: () => Promise<void>;
}

interface AdminAuthGateProps {
  onNavigateHome: () => void;
  children: (ctx: AdminAuthContext) => ReactNode;
}

export function AdminAuthGate({
  onNavigateHome,
  children,
}: AdminAuthGateProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(Boolean(auth));
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth) return;

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (nextUser && !isAuthorizedAdmin(nextUser)) {
        const deniedEmail = nextUser.email ?? 'Unknown account';
        setAuthError(
          `Access denied for ${deniedEmail}. Only ${ADMIN_EMAIL} is authorized to sign in.`
        );
        setUser(null);
        setAuthLoading(false);
        await signOut(auth!);
        return;
      }

      setUser(nextUser);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleGoogleSignIn = async () => {
    if (!auth || !googleProvider) return;
    setAuthError(null);
    setSigningIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (!isAuthorizedAdmin(result.user)) {
        const deniedEmail = result.user.email ?? 'Unknown account';
        await signOut(auth);
        setUser(null);
        setAuthError(
          `Access denied for ${deniedEmail}. Only ${ADMIN_EMAIL} is authorized to sign in.`
        );
      }
    } catch (err) {
      const code =
        typeof err === 'object' && err && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError(null);
      } else {
        setAuthError(
          err instanceof Error ? err.message : 'Google sign-in failed.'
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    if (!auth) return;
    await signOut(auth);
    setUser(null);
    setAuthError(null);
  };

  if (!isFirebaseConfigured) {
    return (
      <div className="admin-auth-shell">
        <div className="admin-auth-card">
          <div className="admin-auth-icon">
            <AlertTriangle size={26} />
          </div>
          <h1>Firebase Setup Required</h1>
          <p className="admin-auth-sub">
            Add your Firebase Web App credentials to <code>.env.local</code> to
            enable Google Sign-In and Firestore CRUD for{' '}
            <strong>{ADMIN_EMAIL}</strong>.
          </p>
          <pre className="admin-code-block">{`VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=emmetts-travel-globes.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=emmetts-travel-globes
VITE_FIREBASE_STORAGE_BUCKET=emmetts-travel-globes.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...`}</pre>
          <div className="admin-auth-footer">
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={onNavigateHome}
            >
              <ArrowLeft size={15} />
              <span>Back to Travel Globes</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="admin-auth-shell">
        <div className="admin-auth-card admin-auth-loading">
          <Loader2 size={28} className="admin-spin" />
          <p>Checking session…</p>
        </div>
      </div>
    );
  }

  if (!user || !isAuthorizedAdmin(user)) {
    return (
      <div className="admin-auth-shell">
        <div className="admin-auth-card">
          <img
            src="/apple-touch-icon.png"
            alt=""
            className="admin-auth-icon"
          />
          <h1>Emmett’s Travel Globes Admin</h1>

          {authError && (
            <div className="admin-alert is-error">
              <ShieldAlert size={16} />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="button"
            className="admin-google-btn"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
          >
            {signingIn ? (
              <Loader2 size={18} className="admin-spin" />
            ) : (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
            )}
            <span>{signingIn ? 'Signing in…' : 'Sign in with Google'}</span>
          </button>

          <div className="admin-auth-footer">
            <button
              type="button"
              className="admin-link-btn"
              onClick={onNavigateHome}
            >
              <ArrowLeft size={14} />
              <span>Back to Travel Globes</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children({ user, onSignOut: handleSignOut })}</>;
}
