import { config } from 'dotenv';
config();

import admin from 'firebase-admin';

// This is the critical diagnostic step.
console.log("ENV CHECK - Service Account Length:", process.env.FIREBASE_SERVICE_ACCOUNT?.length);

if (!admin.apps.length) {
  const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
  
  if (!serviceAccountString) {
    throw new Error(`
      ================================================================================
      FIREBASE ADMIN SDK AUTHENTICATION ERROR
      ================================================================================
      The 'FIREBASE_SERVICE_ACCOUNT' environment variable is not set.
      ================================================================================
    `);
  }

  try {
    const serviceAccount = JSON.parse(serviceAccountString);
    
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      // FIX: Ensure no "gs://" and no trailing spaces or slashes
      storageBucket: "studio-6785763299-c920b.firebasestorage.app",
    });

    // --- DIAGNOSTIC TEST ---
    // This will run immediately to tell you if the bucket is actually valid.
    const bucket = admin.storage().bucket();
    bucket.exists()
      .then(([exists]) => {
        if (exists) {
          console.log("✅ SUCCESS: Firebase Storage bucket connected successfully.");
        } else {
          console.error("❌ ERROR: The bucket name is correct, but the bucket does not exist in Firebase.");
          console.error("Try changing '.firebasestorage.app' to '.appspot.com' in your code.");
        }
      })
      .catch(err => {
        console.error("❌ STORAGE AUTH ERROR:", err.message);
      });
    // -----------------------

  } catch (e: any) {
    throw new Error(`
      ================================================================================
      FIREBASE ADMIN SDK PARSING ERROR
      ================================================================================
      Parsing Error: ${e.message}
      ================================================================================
    `);
  }
}

export const adminAuth = admin.auth();
export const adminFirestore = admin.firestore();
export const adminStorage = admin.storage();
export const adminApp = admin.app();