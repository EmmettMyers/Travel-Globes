import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { GLOBES, GlobeItem } from '../data/globes';
import { db } from '../lib/firebase';
import { GLOBES_COLLECTION, normalizeGlobeDoc } from '../lib/globesService';

export type GlobesDataSource = 'static' | 'firestore';

export interface UseGlobesResult {
  globes: GlobeItem[];
  source: GlobesDataSource;
  firestoreCount: number;
  loading: boolean;
  error: string | null;
}

export function useGlobes(): UseGlobesResult {
  const [globes, setGlobes] = useState<GlobeItem[]>(GLOBES);
  const [source, setSource] = useState<GlobesDataSource>('static');
  const [firestoreCount, setFirestoreCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(Boolean(db));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!db) return;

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
        settled = true;
        window.clearTimeout(timeoutId);
        setFirestoreCount(snapshot.size);
        if (snapshot.size > 0) {
          const items = snapshot.docs
            .map((docSnap) => normalizeGlobeDoc(docSnap.id, docSnap.data()))
            .sort((a, b) => a.name.localeCompare(b.name));
          setGlobes(items);
          setSource('firestore');
        } else {
          setGlobes(GLOBES);
          setSource('static');
        }
        setError(null);
        setLoading(false);
      },
      (err) => {
        settled = true;
        window.clearTimeout(timeoutId);
        console.warn('Firestore globes subscription error:', err);
        setError(err.message);
        setGlobes(GLOBES);
        setSource('static');
        setLoading(false);
      }
    );

    return () => {
      window.clearTimeout(timeoutId);
      unsubscribe();
    };
  }, []);

  return { globes, source, firestoreCount, loading, error };
}
