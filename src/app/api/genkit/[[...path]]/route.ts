/**
 * @fileoverview This file creates a Next.js API route handler for all Genkit flows.
 * It imports the flows defined in the `src/ai/flows` directory and exports them
 * through the `createApiHandler` from `@genkit-ai/next`. This allows the frontend
 * to securely call the backend flows.
 */

import { createApiHandler } from '@genkit-ai/next';
import '@/ai/flows/ppt-auto-generation';
import '@/ai/flows/user-management';

export const { GET, POST } = createApiHandler();
