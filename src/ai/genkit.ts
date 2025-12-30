'use server';
import {genkit} from 'genkit';

export const ai = genkit({
  enableTracingAndMetrics: true,
});
