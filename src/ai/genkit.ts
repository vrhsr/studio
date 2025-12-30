/**
 * @fileoverview This file initializes the Genkit AI singleton with the necessary plugins.
 * It is the central configuration point for all AI-related functionality.
 */
'use server';

import {genkit} from 'genkit';
// The googleAI import will be added back later with a compatible version.
// import {googleAI} from '@genkit-ai/google-genai';

export const ai = genkit({
  // We will add the googleAI() plugin here once the dependency issues are fully resolved.
  // plugins: [googleAI()],
  logLevel: 'debug',
  enableTracingAndMetrics: true,
});
