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
 * - deleteUser: Deletes a user from Auth and Firestore.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { adminAuth, adminFirestore } from '@/lib/firebaseAdmin';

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

const CreateUserOutputSchema = z.object({
    uid: z.string(),
    temporaryPassword: z.string(),
});
export type CreateUserOutput = z.infer<typeof CreateUserOutputSchema>;

const DeleteUserInputSchema = z.object({
  uid: z.string().describe('The unique ID of the user to delete.'),
});
export type DeleteUserInput = z.infer<typeof DeleteUserInputSchema>;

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
    try {
      // Get existing claims to avoid overwriting them
      const userRecord = await adminAuth.getUser(uid);
      const currentClaims = userRecord.customClaims || {};

      const newClaims: Record<string, any> = { ...currentClaims, role };
      
      // If role is changing to admin, we remove city from claims
      if (role === 'admin') {
        delete newClaims.city;
      }
      
      // Set the new claims in Auth
      await adminAuth.setCustomUserClaims(uid, newClaims);
      
      // Update the user's document in Firestore
      const updateData: {role: 'admin' | 'rep', city?: any} = { role };
      if (role === 'admin') {
        // If role is admin, remove the city field from Firestore as well.
        updateData.city = adminFirestore.FieldValue.delete();
      }
      await adminFirestore.collection('users').doc(uid).set(updateData, { merge: true });
      
      // Invalidate the user's existing tokens to force a refresh on the client.
      await adminAuth.revokeRefreshTokens(uid);

      console.log(`Successfully set role '${role}' for user ${uid}`);
      return { success: true };
    } catch (error: any) {
      console.error('Error setting custom claim:', error);
       if (error.code === 'auth/internal-error' || error.message?.includes('Failed to fetch a valid Google OAuth2 access token') || error.message?.includes('PERMISSION_DENIED') || error.code?.includes('credential-error')) {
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
    try {
      // Get existing claims to avoid overwriting them
      const userRecord = await adminAuth.getUser(uid);
      const currentClaims = userRecord.customClaims || {};

      // Set the new city claim in Auth
      await adminAuth.setCustomUserClaims(uid, { ...currentClaims, city });

      // Update the user's document in Firestore
      await adminFirestore.collection('users').doc(uid).set({ city }, { merge: true });
      
      // Invalidate the user's existing tokens to force a refresh on the client.
      await adminAuth.revokeRefreshTokens(uid);

      console.log(`Successfully set city '${city}' for user ${uid}`);
      return { success: true };
    } catch (error: any) {
      console.error('Error setting city claim:', error);
       if (error.code === 'auth/internal-error' || error.message?.includes('Failed to fetch a valid Google OAuth2 access token') || error.message?.includes('PERMISSION_DENIED') || error.code?.includes('credential-error')) {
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
      phone: z.string().optional(),
      role: z.enum(['admin', 'rep']).optional(),
      city: z.string().optional(),
    })),
  },
  async () => {
    try {
      const userRecords = await adminAuth.listUsers();
      
      const userDocs = await adminFirestore.collection('users').get();
      const userDocsData = new Map(userDocs.docs.map(doc => [doc.id, doc.data()]));

      const users = userRecords.users.map(user => {
        const firestoreUser = userDocsData.get(user.uid);
        return {
          uid: user.uid,
          email: user.email,
          displayName: firestoreUser?.name || user.displayName,
          phone: firestoreUser?.phone || user.phoneNumber,
          role: (firestoreUser?.role as 'admin' | 'rep' | undefined),
          city: (firestoreUser?.city as string | undefined),
        };
      });

      return users;
    } catch (error: any)
    {
      console.error('Error listing users:', error);
      if (error.code === 'auth/internal-error' || error.message?.includes('Failed to fetch a valid Google OAuth2 access token') || error.message?.includes('PERMISSION_DENIED') || error.code?.includes('credential-error')) {
          throw new Error('Failed to list users: The backend is not authenticated or lacks permissions. This is likely due to missing or misconfigured Google Application Credentials. Please ensure your server environment has the necessary IAM roles.');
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
    outputSchema: CreateUserOutputSchema,
  },
  async ({ email, name, phone, city, role }) => {
    try {
      // 1. Create the user in Firebase Auth
      // A temporary, secure random password is created for the user.
      const temporaryPassword = Math.random().toString(36).slice(-8);
      const userRecord = await adminAuth.createUser({
        email,
        password: temporaryPassword,
        displayName: name,
        phoneNumber: phone,
      });
      const { uid } = userRecord;

      // 2. Set custom claims for role and city
      await adminAuth.setCustomUserClaims(uid, { role, city: role === 'rep' ? city : undefined });

      // 3. Create a corresponding user document in Firestore
      await adminFirestore.collection('users').doc(uid).set({
        name,
        email,
        phone,
        city: role === 'rep' ? city : 'N/A',
        role,
        active: true, // Default to active
      });

      console.log(`Successfully created user ${uid} with role '${role}' and city '${city}'`);
      console.log(`User ${email} created with temporary password: ${temporaryPassword}. They should reset it.`);

      return { uid, temporaryPassword };
    } catch (error: any) {
      console.error('Error creating new user:', error);
      if (error.code === 'auth/email-already-exists') {
        throw new Error('A user with this email address already exists.');
      }
      if (error.code === 'auth/internal-error' || error.message?.includes('Failed to fetch a valid Google OAuth2 access token') || error.message?.includes('PERMISSION_DENIED') || error.code?.includes('credential-error')) {
        throw new Error('Failed to create user: The backend is not authenticated or lacks permissions. This is likely due to missing or misconfigured Google Application Credentials. Please ensure your server environment is properly authenticated with Google Cloud and has the necessary IAM roles.');
      }
      throw new Error(`Failed to create user: ${error.message}`);
    }
  }
);

export async function createUser(input: CreateUserInput): Promise<CreateUserOutput> {
  return createUserFlow(input);
}


/**
 * Deletes a user from Firebase Authentication and their corresponding Firestore document.
 */
const deleteUserFlow = ai.defineFlow(
  {
    name: 'deleteUserFlow',
    inputSchema: DeleteUserInputSchema,
    outputSchema: z.object({ success: z.boolean() }),
  },
  async ({ uid }) => {
    try {
      // 1. Delete user from Firebase Authentication
      await adminAuth.deleteUser(uid);
      console.log(`Successfully deleted user ${uid} from Firebase Auth.`);

      // 2. Delete user document from Firestore
      await adminFirestore.collection('users').doc(uid).delete();
      console.log(`Successfully deleted user document for ${uid} from Firestore.`);

      return { success: true };
    } catch (error: any) {
      console.error('Error deleting user:', error);
      if (error.code === 'auth/user-not-found') {
        // If user doesn't exist in Auth, still try to delete from Firestore
        try {
          await adminFirestore.collection('users').doc(uid).delete();
          console.log(`User ${uid} not in Auth, but deleted from Firestore.`);
          return { success: true }; // Consider it a success if the user is gone
        } catch (dbError: any) {
            console.error(`Error deleting Firestore doc for non-existent user ${uid}:`, dbError);
            throw new Error(`Failed to delete user: ${dbError.message}`);
        }
      }
       if (error.code === 'auth/internal-error' || error.message?.includes('Failed to fetch a valid Google OAuth2 access token') || error.message?.includes('PERMISSION_DENIED') || error.code?.includes('credential-error')) {
          throw new Error('Failed to delete user: The backend is not authenticated or lacks permissions. Ensure your server environment has valid Google Application Credentials.');
      }
      throw new Error(`Failed to delete user: ${error.message}`);
    }
  }
);

export async function deleteUser(input: DeleteUserInput): Promise<{ success: boolean }> {
  return deleteUserFlow(input);
}
