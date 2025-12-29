// This is a new file

'use server';

/**
 * @fileOverview Flows for managing user roles and claims via the Firebase Admin SDK.
 * - setUserRole: Sets a custom claim 'role' on a user.
 * - listAllUsers: Lists all users from Firebase Auth.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getAuth } from 'firebase-admin/auth';
import { initializeApp, getApps, App } from 'firebase-admin/app';

// Define Zod schemas for input and output types
const SetUserRoleInputSchema = z.object({
  uid: z.string().describe('The unique ID of the user.'),
  role: z.enum(['admin', 'rep']).describe("The role to assign: 'admin' or 'rep'."),
});
export type SetUserRoleInput = z.infer<typeof SetUserRoleInputSchema>;

export const RoleUserSchema = z.object({
  uid: z.string(),
  email: z.string().optional(),
  displayName: z.string().optional(),
  role: z.enum(['admin', 'rep']).optional(),
  city: z.string().optional(),
});
export type RoleUser = z.infer<typeof RoleUserSchema>;

// Initialize Firebase Admin SDK
function getFirebaseAdminApp(): App {
  if (getApps().length > 0) {
    return getApps()[0];
  }
  // This relies on GOOGLE_APPLICATION_CREDENTIALS env var being set
  return initializeApp(); 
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
    // In a real app, you would add middleware here to check
    // if the calling user is an admin.
    // middleware: [ someAdminCheckMiddleware ],
  },
  async ({ uid, role }) => {
    const adminApp = getFirebaseAdminApp();
    const auth = getAuth(adminApp);

    try {
      // Get existing claims to avoid overwriting them
      const userRecord = await auth.getUser(uid);
      const currentClaims = userRecord.customClaims || {};

      // Set the new role claim
      await auth.setCustomUserClaims(uid, { ...currentClaims, role });
      console.log(`Successfully set role '${role}' for user ${uid}`);

      return { success: true };
    } catch (error: any) {
      console.error('Error setting custom claim:', error);
      throw new Error(`Failed to set user role: ${error.message}`);
    }
  }
);
export async function setUserRole(input: SetUserRoleInput): Promise<{success: boolean}> {
    return setUserRoleFlow(input);
}


/**
 * A secure flow to list all users from Firebase Authentication.
 * This should also be protected and only accessible by admins.
 */
const listAllUsersFlow = ai.defineFlow(
  {
    name: 'listAllUsersFlow',
    outputSchema: z.array(RoleUserSchema),
    // middleware: [ someAdminCheckMiddleware ],
  },
  async () => {
    const adminApp = getFirebaseAdminApp();
    const auth = getAuth(adminApp);

    try {
      const userRecords = await auth.listUsers();
      const users = userRecords.users.map((user) => ({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        role: (user.customClaims?.['role'] as 'admin' | 'rep' | undefined),
        // Placeholder for city - this would come from Firestore
        city: (user.customClaims?.['city'] as string | undefined),
      }));
      return users;
    } catch (error: any) {
      console.error('Error listing users:', error);
      throw new Error(`Failed to list users: ${error.message}`);
    }
  }
);

export async function listAllUsers(): Promise<RoleUser[]> {
    return listAllUsersFlow();
}