'use server';
/**
 * @fileOverview User management flows for creating users, assigning roles, and other admin tasks.
 * These flows use the Firebase Admin SDK to perform privileged operations.
 *
 * - createUser - Creates a new Firebase user and sets their custom claims.
 * - setUserRole - Sets the role ('admin' or 'rep') for a given user.
 * - setUserCity - Sets the assigned city for a given user.
 * - listAllUsers - Retrieves a list of all users with their roles and cities.
 * - deleteUser - Permanently deletes a user from Firebase Authentication.
 */

import { ai } from '@/ai/genkit';
import { adminAuth, adminFirestore } from '@/lib/firebaseAdmin';
import { z } from 'zod';
import { defineFlow } from 'genkit';

// Define Zod schemas for input validation
const CreateUserInputSchema = z.object({
  name: z.string().min(1, { message: 'Display name is required.' }),
  email: z.string().email({ message: 'A valid email is required.' }),
  phone: z.string().min(10, { message: 'Phone number is required.' }),
  role: z.enum(['admin', 'rep']),
  city: z.string(),
});
export type CreateUserInput = z.infer<typeof CreateUserInputSchema>;

const SetUserRoleInputSchema = z.object({
  uid: z.string(),
  role: z.enum(['admin', 'rep']),
});
export type SetUserRoleInput = z.infer<typeof SetUserRoleInputSchema>;

const SetUserCityInputSchema = z.object({
  uid: z.string(),
  city: z.string(),
});
export type SetUserCityInput = z.infer<typeof SetUserCityInputSchema>;

const DeleteUserInputSchema = z.object({
  uid: z.string(),
});
export type DeleteUserInput = z.infer<typeof DeleteUserInputSchema>;

const RoleUserSchema = z.object({
    uid: z.string(),
    email: z.string().optional(),
    displayName: z.string().optional(),
    phone: z.string().optional(),
    role: z.enum(['admin', 'rep']).optional(),
    city: z.string().optional(),
});
type RoleUser = z.infer<typeof RoleUserSchema>;

// A temporary, randomly generated password for new users.
function generateTemporaryPassword(): string {
  return Math.random().toString(36).slice(-8);
}


/**
 * Flow to create a new user.
 * This flow generates a temporary password and sets custom claims for role and city.
 */
export const createUser = defineFlow(
  {
    name: 'createUser',
    inputSchema: CreateUserInputSchema,
    outputSchema: z.object({
      uid: z.string(),
      temporaryPassword: z.string(),
    }),
  },
  async (input) => {
    const temporaryPassword = generateTemporaryPassword();

    // Create the user in Firebase Auth
    const userRecord = await adminAuth.createUser({
      email: input.email,
      phoneNumber: input.phone,
      password: temporaryPassword,
      displayName: input.name,
      emailVerified: false, // Can be set to true if you have a verification flow
      disabled: false,
    });

    // Set custom claims for role-based access control
    await adminAuth.setCustomUserClaims(userRecord.uid, {
      role: input.role,
      city: input.city,
    });
    
    // Also save user details to Firestore for easier querying/listing
    const userDocRef = adminFirestore.collection('users').doc(userRecord.uid);
    await userDocRef.set({
        name: input.name,
        email: input.email,
        phone: input.phone,
        role: input.role,
        city: input.city,
        active: true,
    });


    return {
      uid: userRecord.uid,
      temporaryPassword: temporaryPassword,
    };
  }
);


/**
 * Flow to set a user's role.
 */
export const setUserRole = defineFlow(
  {
    name: 'setUserRole',
    inputSchema: SetUserRoleInputSchema,
    outputSchema: z.void(),
  },
  async ({ uid, role }) => {
    const user = await adminAuth.getUser(uid);
    const claims = user.customClaims || {};
    
    await adminAuth.setCustomUserClaims(uid, { ...claims, role });

    // Update Firestore as well
    const userDocRef = adminFirestore.collection('users').doc(uid);
    await userDocRef.update({ role });

    // Invalidate existing sessions to force re-authentication with new claims
    await adminAuth.revokeRefreshTokens(uid);
  }
);

/**
 * Flow to set a user's city.
 */
export const setUserCity = defineFlow(
  {
    name: 'setUserCity',
    inputSchema: SetUserCityInputSchema,
    outputSchema: z.void(),
  },
  async ({ uid, city }) => {
    const user = await adminAuth.getUser(uid);
    const claims = user.customClaims || {};

    await adminAuth.setCustomUserClaims(uid, { ...claims, city });

    // Update Firestore as well
    const userDocRef = adminFirestore.collection('users').doc(uid);
    await userDocRef.update({ city });
    
    // Invalidate existing sessions to force re-authentication with new claims
    await adminAuth.revokeRefreshTokens(uid);
  }
);

/**
 * Flow to list all users with their custom claims.
 */
export const listAllUsers = defineFlow(
  {
    name: 'listAllUsers',
    inputSchema: z.void(),
    outputSchema: z.array(RoleUserSchema),
  },
  async () => {
    const users: RoleUser[] = [];
    let pageToken;

    do {
      const listUsersResult = await adminAuth.listUsers(1000, pageToken);
      listUsersResult.users.forEach((userRecord) => {
        users.push({
          uid: userRecord.uid,
          email: userRecord.email,
          displayName: userRecord.displayName,
          phone: userRecord.phoneNumber,
          role: userRecord.customClaims?.['role'] as 'admin' | 'rep' | undefined,
          city: userRecord.customClaims?.['city'] as string | undefined,
        });
      });
      pageToken = listUsersResult.pageToken;
    } while (pageToken);

    return users;
  }
);

/**
 * Flow to delete a user.
 */
export const deleteUser = defineFlow(
    {
        name: 'deleteUser',
        inputSchema: DeleteUserInputSchema,
        outputSchema: z.void(),
    },
    async ({ uid }) => {
        // Delete from Firestore first
        await adminFirestore.collection('users').doc(uid).delete();
        // Then delete from Firebase Auth
        await adminAuth.deleteUser(uid);
    }
);
