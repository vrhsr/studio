import admin from 'firebase-admin';
import {config} from 'dotenv';

// Explicitly load environment variables from a .env file
config();

if (!admin.apps.length) {
  // Check if the service account key is available in the environment
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
    throw new Error(
      'FIREBASE_SERVICE_ACCOUNT environment variable is not set. Please ensure it is correctly configured in your .env or .env.local file.'
    );
  }

  try {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  } catch (e: any) {
    console.error(
      'Failed to parse or use FIREBASE_SERVICE_ACCOUNT. Make sure it is a valid, single-line JSON string.',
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
