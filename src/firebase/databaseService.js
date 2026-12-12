import { ref, onValue, set, update } from 'firebase/database';
import { getFirebaseDb, isFirebaseConfigured } from './config';

/**
 * Firebase Realtime Database paths defined by the Smart Pandal architecture:
 * - /pandal/current
 * - /pandal/crowd
 * - /pandal/environment
 * - /pandal/gates
 * - /pandal/lighting
 * - /pandal/alerts
 * - /pandal/settings
 */
export const PANDAL_PATHS = {
  current: 'pandal/current',
  crowd: 'pandal/crowd',
  environment: 'pandal/environment',
  gates: 'pandal/gates',
  lighting: 'pandal/lighting',
  alerts: 'pandal/alerts',
  settings: 'pandal/settings',
};

/**
 * Subscribe to real-time updates across all /pandal/* nodes.
 * Never fabricates data when disconnected or unconfigured.
 */
export function subscribeToPandalDatabase({ onData, onError }) {
  if (!isFirebaseConfigured()) {
    onError?.(
      new Error(
        'Firebase credentials are not configured. Copy frontend/.env.example to frontend/.env and add your project credentials.'
      )
    );
    return () => {};
  }

  const db = getFirebaseDb();
  if (!db) {
    onError?.(new Error('Unable to initialize Firebase Realtime Database.'));
    return () => {};
  }

  const rootRef = ref(db, 'pandal');
  const unsubscribe = onValue(
    rootRef,
    (snapshot) => {
      const val = snapshot.val();
      onData?.(val || null);
    },
    (error) => {
      onError?.(error);
    }
  );

  return () => unsubscribe();
}

/**
 * Push updated settings from the Settings page to /pandal/settings in LIVE MODE.
 */
export async function saveLiveSettings(settings) {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured.');
  await set(ref(db, PANDAL_PATHS.settings), {
    ...settings,
    updatedAt: Date.now(),
  });
}

/**
 * Acknowledge an alert record in /pandal/alerts/{id}.
 */
export async function acknowledgeLiveAlert(alertId) {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured.');
  await update(ref(db, `${PANDAL_PATHS.alerts}/${alertId}`), {
    acknowledged: true,
    acknowledgedAt: Date.now(),
  });
}
