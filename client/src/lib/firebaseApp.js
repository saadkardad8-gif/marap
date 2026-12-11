// The one Firebase app instance, created lazily, with App Check when a site key is configured.
// App Check proves that requests come from this website (reCAPTCHA Enterprise, invisible to players),
// so a script that copied the public config can't use the database once enforcement is switched on
// in the Firebase console.
const env = import.meta.env || {};
export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};
const APPCHECK_KEY = env.VITE_APPCHECK_SITE_KEY;
export const appCheckEnabled = Boolean(APPCHECK_KEY && firebaseConfig.apiKey);

let ready = null;
export function firebaseApp() {
  if (!ready) {
    ready = import('firebase/app').then(async ({ getApps, initializeApp }) => {
      const app = getApps()[0] ?? initializeApp(firebaseConfig);
      if (!appCheckEnabled) return { app, appCheck: null, ac: null };
      const ac = await import('firebase/app-check');
      const appCheck = ac.initializeAppCheck(app, { provider: new ac.ReCaptchaEnterpriseProvider(APPCHECK_KEY), isTokenAutoRefreshEnabled: true });
      return { app, appCheck, ac };
    });
  }
  return ready;
}

/** Headers for direct REST calls to Firestore: the App Check token when App Check is on. */
export async function appCheckHeaders() {
  if (!appCheckEnabled) return {};
  try {
    const { appCheck, ac } = await firebaseApp();
    const { token } = await ac.getToken(appCheck, false);
    return { 'X-Firebase-AppCheck': token };
  } catch { return {}; }
}
