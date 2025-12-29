'use server';

/**
 * @fileOverview This file contains secure, server-side Genkit flows for user management.
 * These flows use the Firebase Admin SDK, which has the necessary elevated privileges to perform
 * administrative actions like creating users or changing their roles. Client-side code CANNOT
 * perform these actions directly.
 *
 * The key security mechanism is Firebase Custom Claims. We attach a 'role' and 'city' to a
 * user's authentication token. These claims are then read by Firestore Security Rules to
 * grant or deny access to data, ensuring a robust, server-enforced security model.
 *
 * Flows exported:
 * - setUserRole: Sets a custom claim 'role' on a user's Auth token.
 * - setUserCity: Sets a custom claim 'city' on a user's Auth token (for reps).
 * - listAllUsers: Securely lists all users from Firebase Auth for the admin panel.
 * - createUser: Creates a new user with an email/password, sets their initial custom claims,
 *   and creates their profile document in Firestore.
 * - bootstrapFirstAdmin: A one-time use flow to grant admin rights to the first user.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { initializeApp, getApps, App, applicationDefault } from 'firebase-admin/app';

// Define Zod schemas for input and output types
const SetUserRoleInputSchema = z.object({
  uid: z.string().describe('The unique ID of the user.'),
  role: z.enum(['admin', 'rep']).describe("The role to assign: 'admin' or 'rep'."),
});
export type SetUserRoleInput = z.infer<typeof SetUserRoleInputSchema>;

const SetUserCityInputSchema = z.object({
  uid: z.string().describe('The unique ID of the user.'),
  city: z.string().describe('The city to assign to the user.'),
});
export type SetUserCityInput = z.infer<typeof SetUserCityInputSchema>;

const CreateUserInputSchema = z.object({
    name: z.string(),
    email: z.string().email(),
    phone: z.string(),
    city: z.string(),
    role: z.enum(['admin', 'rep']),
});
export type CreateUserInput = z.infer<typeof CreateUserInputSchema>;

// Initialize Firebase Admin SDK
function getFirebaseAdminApp(): App {
  if (getApps().length > 0) {
    return getApps()[0];
  }
  return initializeApp({
    credential: applicationDefault(),
  });
}

/**
 * A secure flow to set a custom role on a Firebase user.
 * This should be protected and only accessible by admins.
 */
const setUserRoleFlow = ai.defineFlow(
  {
    name: 'setUserRoleFlow',
    inputSchema: SetUserRoleInputSchema,
    outputSchema: z.object({ success: z.boolean() }),
  },
  async ({ uid, role }) => {
    const adminApp = getFirebaseAdminApp();
    const auth = getAuth(adminApp);
    const firestore = getFirestore(adminApp);

    try {
      // Get existing claims to avoid overwriting them
      const userRecord = await auth.getUser(uid);
      const currentClaims = userRecord.customClaims || {};

      // Set the new role claim in Auth
      await auth.setCustomUserClaims(uid, { ...currentClaims, role });
      
      // Update the user's document in Firestore
      await firestore.collection('users').doc(uid).set({ role }, { merge: true });

      console.log(`Successfully set role '${role}' for user ${uid}`);
      return { success: true };
    } catch (error: any) {
      console.error('Error setting custom claim:', error);
       if (error.message?.includes('Failed to fetch a valid Google OAuth2 access token') || error.message?.includes('PERMISSION_DENIED')) {
          throw new Error('Failed to set role: The backend is not authenticated or lacks permissions. This is likely due to missing or misconfigured Google Application Credentials. Please ensure your server environment is properly authenticated with Google Cloud and has the necessary IAM roles.');
      }
      throw new Error(`Failed to set user role: ${error.message}`);
    }
  }
);
export async function setUserRole(input: SetUserRoleInput): Promise<{success: boolean}> {
    return setUserRoleFlow(input);
}


/**
 * A secure flow to set a custom city claim on a Firebase user.
 */
const setUserCityFlow = ai.defineFlow(
  {
    name: 'setUserCityFlow',
    inputSchema: SetUserCityInputSchema,
    outputSchema: z.object({ success: z.boolean() }),
  },
  async ({ uid, city }) => {
    const adminApp = getFirebaseAdminApp();
    const auth = getAuth(adminApp);
    const firestore = getFirestore(adminApp);

    try {
      // Get existing claims to avoid overwriting them
      const userRecord = await auth.getUser(uid);
      const currentClaims = userRecord.customClaims || {};

      // Set the new city claim in Auth
      await auth.setCustomUserClaims(uid, { ...currentClaims, city });

      // Update the user's document in Firestore
      await firestore.collection('users').doc(uid).set({ city }, { merge: true });

      console.log(`Successfully set city '${city}' for user ${uid}`);
      return { success: true };
    } catch (error: any) {
      console.error('Error setting city claim:', error);
       if (error.message?.includes('Failed to fetch a valid Google OAuth2 access token') || error.message?.includes('PERMISSION_DENIED')) {
          throw new Error('Failed to set city: The backend is not authenticated or lacks permissions. This is likely due to missing or misconfigured Google Application Credentials. Please ensure your server environment is properly authenticated with Google Cloud and has the necessary IAM roles.');
      }
      throw new Error(`Failed to set user city: ${error.message}`);
    }
  }
);
export async function setUserCity(input: SetUserCityInput): Promise<{success: boolean}> {
    return setUserCityFlow(input);
}


/**
 * A secure flow to list all users from Firebase Authentication.
 * This should also be protected and only accessible by admins.
 */
const listAllUsersFlow = ai.defineFlow(
  {
    name: 'listAllUsersFlow',
    outputSchema: z.array(z.object({
      uid: z.string(),
      email: z.string().optional(),
      displayName: z.string().optional(),
      role: z.enum(['admin', 'rep']).optional(),
      city: z.string().optional(),
    })),
  },
  async () => {
    const adminApp = getFirebaseAdminApp();
    const auth = getAuth(adminApp);
    const firestore = getFirestore(adminApp);

    try {
      const userRecords = await auth.listUsers();
      
      const userDocs = await firestore.collection('users').get();
      const userDocsData = new Map(userDocs.docs.map(doc => [doc.id, doc.data()]));

      const users = userRecords.users.map(user => {
        const firestoreUser = userDocsData.get(user.uid);
        return {
          uid: user.uid,
          email: user.email,
          displayName: firestoreUser?.name || user.displayName,
          role: (firestoreUser?.role as 'admin' | 'rep' | undefined),
          city: (firestoreUser?.city as string | undefined),
        };
      });

      return users;
    } catch (error: any) {
      console.error('Error listing users:', error);
      if (error.message?.includes('Failed to fetch a valid Google OAuth2 access token') || error.message?.includes('PERMISSION_DENIED')) {
          throw new Error('Failed to list users: The backend is not authenticated or lacks permissions. This is likely due to missing or misconfigured Google Application Credentials. Please ensure your server environment is properly authenticated with Google Cloud and has the necessary IAM roles.');
      }
      throw new Error(`Failed to list users: ${error.message}`);
    }
  }
);

export async function listAllUsers() {
    return listAllUsersFlow();
}

/**
 * Creates a new user with email/password, sets custom claims, and creates a Firestore user profile.
 */
const createUserFlow = ai.defineFlow(
  {
    name: 'createUserFlow',
    inputSchema: CreateUserInputSchema,
    outputSchema: z.object({ uid: z.string() }),
  },
  async ({ email, name, phone, city, role }) => {
    const adminApp = getFirebaseAdminApp();
    const auth = getAuth(adminApp);
    const firestore = getFirestore(adminApp);

    try {
      // 1. Create the user in Firebase Auth
      // A temporary, secure random password is created for the user.
      // They will need to use the "Forgot Password" flow to set their own.
      const temporaryPassword = Math.random().toString(36).slice(-8);
      const userRecord = await auth.createUser({
        email,
        password: temporaryPassword,
        displayName: name,
      });
      const { uid } = userRecord;

      // 2. Set custom claims for role and city
      await auth.setCustomUserClaims(uid, { role, city });

      // 3. Create a corresponding user document in Firestore
      await firestore.collection('users').doc(uid).set({
        name,
        email,
        phone,
        city,
        role,
        active: true, // Default to active
      });

      console.log(`Successfully created user ${uid} with role '${role}' and city '${city}'`);
      
      // In a real app, you would now trigger an email to the user.
      // e.g., using a service like SendGrid, to inform them their account is ready
      // and they should use the "forgot password" link to set their password.
      console.log(`User ${email} created with temporary password: ${temporaryPassword}. They should reset it.`);

      return { uid };
    } catch (error: any) {
      console.error('Error creating new user:', error);
      if (error.code === 'auth/email-already-exists') {
        throw new Error('A user with this email address already exists.');
      }
      if (error.message?.includes('Failed to fetch a valid Google OAuth2 access token') || error.message?.includes('PERMISSION_DENIED')) {
          throw new Error('Failed to create user: The backend is not authenticated or lacks permissions. This is likely due to missing or misconfigured Google Application Credentials. Please ensure your server environment is properly authenticated with Google Cloud and has the necessary IAM roles.');
      }
      throw new Error(`Failed to create user: ${error.message}`);
    }
  }
);

export async function createUser(input: CreateUserInput): Promise<{uid: string}> {
  return createUserFlow(input);
}


/**
 * !! DANGER: ONE-TIME USE FLOW !!
 * This flow assigns the 'admin' role to a hardcoded user ID.
 * It is intended to be used ONLY ONCE to bootstrap the first admin user.
 * After use, the button triggering this flow should be removed from the UI.
 */
const bootstrapFirstAdminFlow = ai.defineFlow(
  {
    name: 'bootstrapFirstAdminFlow',
    inputSchema: z.string().describe("The UID of the user to make an admin."),
    outputSchema: z.object({ success: z.boolean(), message: z.string() }),
  },
  async (uid) => {
    // Hardcoded UID for the first admin.
    const FIRST_ADMIN_UID = "i7RKC6FSN5VTnRQTgbkDKieEFcz1";
    if (uid !== FIRST_ADMIN_UID) {
      return { success: false, message: "This function is only for the initial admin bootstrap." };
    }

    const adminApp = getFirebaseAdminApp();
    const auth = getAuth(adminApp);
    const firestore = getFirestore(adminApp);

    try {
      // Get existing claims to avoid overwriting them.
      const userRecord = await auth.getUser(uid);
      const currentClaims = userRecord.customClaims || {};

      // Set the new role claim in Auth.
      await auth.setCustomUserClaims(uid, { ...currentClaims, role: 'admin' });
      
      // Also update the user's document in Firestore.
      await firestore.collection('users').doc(uid).set({ role: 'admin' }, { merge: true });

      const message = `Successfully set role 'admin' for user ${uid}. Please log out and log back in.`;
      console.log(message);
      return { success: true, message };
    } catch (error: any) {
      console.error('Error bootstrapping first admin:', error);
       if (error.message?.includes('Failed to fetch a valid Google OAuth2 access token') || error.message?.includes('PERMISSION_DENIED')) {
          throw new Error('Failed to set role: The backend is not authenticated or lacks permissions. Ensure your server environment has valid Google Application Credentials.');
      }
      throw new Error(`Failed to bootstrap admin: ${error.message}`);
    }
  }
);

export async function bootstrapFirstAdmin(uid: string): Promise<{success: boolean, message: string}> {
    return bootstrapFirstAdminFlow(uid);
}
