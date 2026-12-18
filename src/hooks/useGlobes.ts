import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { GlobeItem } from '../data/globes';
import { db } from '../lib/firebase';
import { GLOBES_COLLECTION, normalizeGlobeDoc } from '../lib/globesService';

export interface UseGlobesResult {
  globes: GlobeItem[];
  loading: boolean;
  error: string | null;
}

export function useGlobes(): UseGlobesResult {
  const [globes, setGlobes] = useState<GlobeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!db) {
      setLoading(false);
      setError(
        'Firebase is not configured. Add VITE_FIREBASE_* keys to .env.local.'
      );
      return;
    }

    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (!settled) {
        setLoading(false);
        setError(
          'Could not reach Cloud Firestore. Make sure a Firestore database has been created in the Firebase Console and firestore.rules are deployed.'
        );
      }
    }, 5000);

    const colRef = collection(db, GLOBES_COLLECTION);
    const unsubscribe = onSnapshot(
      colRef,
      (snapshot) => {
        const fromServer = !snapshot.metadata.fromCache;
        if (snapshot.empty && !fromServer) return;

        settled = true;
        window.clearTimeout(timeoutId);
        const items = snapshot.docs
          .map((docSnap) => normalizeGlobeDoc(docSnap.id, docSnap.data()))
          .sort((a, b) => a.name.localeCompare(b.name));
        setGlobes(items);
        setError(null);
        setLoading(false);
      },
      (err) => {
        window.clearTimeout(timeoutId);
        console.warn('Firestore globes subscription error:', err);
        if (!settled) {
          settled = true;
          setError(err.message);
          setLoading(false);
        }
      }
    );

    return () => {
      window.clearTimeout(timeoutId);
      unsubscribe();
    };
  }, []);

  return { globes, loading, error };
}
