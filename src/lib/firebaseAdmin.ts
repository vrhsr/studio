// IMPORTANT: DO NOT CHECK THIS FILE INTO VERSION CONTROL IF IT CONTAINS SECRETS
import admin from 'firebase-admin';

// This function handles the one-time initialization of the Firebase Admin SDK.
// It ensures that the SDK is only initialized once, which is a requirement.
if (!admin.apps.length) {
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT;
  
  if (!serviceAccountJson) {
    throw new Error(
      'FIREBASE_SERVICE_ACCOUNT environment variable is not set. ' +
      'Please create a .env.local file and add your service account key as a single-line JSON string.'
    );
  }

  try {
    // Initialize the app with a service account credential
    admin.initializeApp({
      credential: admin.credential.cert(JSON.parse(serviceAccountJson)),
    });
  } catch (error: any) {
    throw new Error(
      `Failed to parse FIREBASE_SERVICE_ACCOUNT or initialize Admin SDK. Error: ${error.message}. ` +
      'Ensure the environment variable is a valid, single-line JSON string with newlines in the private key properly escaped as `\\n`.'
    );
  }
}

// Export the initialized services for use in other server-side files.
export const adminApp = admin.app();
export const adminAuth = admin.auth();
export const adminFirestore = admin.firestore();
