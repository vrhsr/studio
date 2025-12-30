
import { config } from 'dotenv';
config();

import admin from 'firebase-admin';
import { firebaseConfig } from '@/firebase/config';

// This is the critical diagnostic step. It will log the content of the environment variable
// to the server console when this file is loaded.
console.log("ENV CHECK:", process.env.FIREBASE_SERVICE_ACCOUNT?.length);

if (!admin.apps.length) {
  // Check if the service account key is available in the environment
  const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
  
  if (!serviceAccountString) {
    throw new Error(
      `
      
      ================================================================================
      FIREBASE ADMIN SDK AUTHENTICATION ERROR
      ================================================================================
      The 'FIREBASE_SERVICE_ACCOUNT' environment variable is not set.
      The backend cannot authenticate with Firebase to manage users or data.

      TO FIX THIS:
      1. Create a file named '.env.local' in the root directory of your project
         (the same folder as 'package.json').

      2. Go to your Firebase project settings, find your service account, and
         generate a new private key. This will download a JSON file.

      3. Open the downloaded JSON file, copy its ENTIRE content, and paste it
         into '.env.local' on a SINGLE LINE, like this:

         FIREBASE_SERVICE_ACCOUNT={"type": "service_account", "project_id": "...", ...}

      4. IMPORTANT: Make sure the JSON is on ONE line and there are no extra spaces.
         The private key inside the JSON must have its newlines replaced with '\\n'.

      5. Restart your development server (Ctrl+C and then 'npm run dev').

      ================================================================================
      
      `
    );
  }

  try {
    const serviceAccount = JSON.parse(serviceAccountString);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      storageBucket: firebaseConfig.storageBucket,
    });
  } catch (e: any) {
    throw new Error(
      `
      
      ================================================================================
      FIREBASE ADMIN SDK PARSING ERROR
      ================================================================================
      The 'FIREBASE_SERVICE_ACCOUNT' environment variable was found, but it could
      not be parsed as valid JSON. This is almost always a formatting error.

      TO FIX THIS:
      1. Open your '.env.local' file.

      2. Ensure the ENTIRE service account content is on a SINGLE line. There
         should be no line breaks except for the '\\n' characters inside the
         private key string itself.

      3. VERY IMPORTANT: The 'private_key' field in your JSON should look like this:
         "private_key": "-----BEGIN PRIVATE KEY-----\\nYOUR_KEY_PART_1\\nYOUR_KEY_PART_2\\n...\\n-----END PRIVATE KEY-----\\n"

      4. Double-check that there are no unescaped double quotes inside the JSON
         string.

      5. Restart your development server after saving the changes.

      Original parsing error: ${e.message}
      ================================================================================
      
      `
    );
  }
}

export const adminAuth = admin.auth();
export const adminFirestore = admin.firestore();
export const adminStorage = admin.storage();
export const adminApp = admin.app();
