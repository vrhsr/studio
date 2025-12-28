'use server';

/**
 * @fileOverview A flow to automatically generate PPTs when doctor data is updated and flagged as 'dirty'.
 *
 * - autoGeneratePPT - A function that handles the PPT generation process.
 * - AutoGeneratePPTInput - The input type for the autoGeneratePPT function.
 * - AutoGeneratePPTOutput - The return type for the autoGeneratePPT function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AutoGeneratePPTInputSchema = z.object({
  doctorId: z.string().describe('The ID of the doctor to generate the PPT for.'),
  slideUrls: z.array(z.string()).describe('An array of slide URLs to include in the PPT.'),
});
export type AutoGeneratePPTInput = z.infer<typeof AutoGeneratePPTInputSchema>;

const AutoGeneratePPTOutputSchema = z.object({
  pptUrl: z.string().describe('The URL of the generated PPT file.'),
});
export type AutoGeneratePPTOutput = z.infer<typeof AutoGeneratePPTOutputSchema>;

export async function autoGeneratePPT(input: AutoGeneratePPTInput): Promise<AutoGeneratePPTOutput> {
  return autoGeneratePPTFlow(input);
}

const generatePptPrompt = ai.definePrompt({
  name: 'generatePptPrompt',
  input: {schema: AutoGeneratePPTInputSchema},
  output: {schema: AutoGeneratePPTOutputSchema},
  prompt: `You are an expert in creating professional medical PPT presentations.

  Based on the provided slide URLs, create a PPT presentation that is suitable for a medical representative to present to doctors.

  Slide URLs:\n{{#each slideUrls}}\n- {{{this}}}\n{{/each}}\n
  Return the URL of the generated PPT file.
  Use markdown formatting.
  `,
});


const autoGeneratePPTFlow = ai.defineFlow(
  {
    name: 'autoGeneratePPTFlow',
    inputSchema: AutoGeneratePPTInputSchema,
    outputSchema: AutoGeneratePPTOutputSchema,
  },
  async input => {
    const {output} = await generatePptPrompt(input);
    return output!;
  }
);
