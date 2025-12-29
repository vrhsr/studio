import admin from 'firebase-admin';

// This is the critical diagnostic step. It will log the content of the environment variable
// to the server console when this file is loaded.
console.log("ENV CHECK:", process.env.FIREBASE_SERVICE_ACCOUNT?.length);

if (!admin.apps.length) {
  // Check if the service account key is available in the environment
  const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
  
  if (!serviceAccountString) {
    throw new Error(
      'FIREBASE_SERVICE_ACCOUNT environment variable is not set or not loaded. Please ensure it is correctly configured in your .env.local file and the server is restarted.'
    );
  }

  try {
    const serviceAccount = JSON.parse(serviceAccountString);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  } catch (e: any) {
    console.error(
      'Failed to parse or use FIREBASE_SERVICE_ACCOUNT. Make sure it is a valid, single-line JSON string in your .env.local file.',
      e
    );
    throw new Error(
      'Firebase Admin SDK initialization failed. Check server logs for details.'
    );
  }
}

export const adminAuth = admin.auth();
export const adminFirestore = admin.firestore();
export const adminApp = admin.app();
