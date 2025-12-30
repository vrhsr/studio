
'use server';

/**
 * @fileOverview A Genkit flow for generating PPTX presentations.
 * This flow takes a doctor's details and selected slides, creates a presentation,
 * uploads it to Supabase, and updates the corresponding record in Firestore.
 */

import { defineFlow } from 'genkit';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import PptxGenJS from 'pptxgenjs';
import { adminFirestore } from '@/lib/firebaseAdmin';
import { allSlides } from '@/lib/slides';
import { uploadToSupabase } from '@/lib/supabase';
import { Timestamp } from 'firebase-admin/firestore';
import { ai } from '@/ai/genkit';


// Define the input schema for the flow using Zod
export const PptGenerationInputSchema = z.object({
  doctorId: z.string(),
  city: z.string(),
  selectedSlides: z.array(z.number()),
  adminUid: z.string(),
});

// Define the output schema for the flow
export const PptGenerationOutputSchema = z.object({
  presentationId: z.string().optional(),
  pptUrl: z.string().optional(),
  error: z.string().optional(),
});


// Export types for use in other parts of the application
export type PptGenerationInput = z.infer<typeof PptGenerationInputSchema>;
export type PptGenerationOutput = z.infer<typeof PptGenerationOutputSchema>;


/**
 * Main flow function to generate a presentation.
 */
export const generatePresentationFlow = defineFlow(
  {
    name: 'generatePresentationFlow',
    inputSchema: PptGenerationInputSchema,
    outputSchema: PptGenerationOutputSchema,
  },
  async (input: PptGenerationInput): Promise<PptGenerationOutput> => {
    const { doctorId, city, selectedSlides, adminUid } = input;

    try {
      if (selectedSlides.length === 0) {
        throw new Error('No slides were selected for the presentation.');
      }
      
      // 1. Create a new PPTX presentation
      const pptx = new PptxGenJS();
      pptx.layout = '16:9';

      // 2. Add selected slides to the presentation
      const slidesToAdd = allSlides.filter(slide => selectedSlides.includes(slide.number)).sort((a,b) => a.number - b.number);
      
      for (const slide of slidesToAdd) {
        const pptxSlide = pptx.addSlide();
        pptxSlide.addImage({
            path: slide.url,
            x: 0,
            y: 0,
            w: '100%',
            h: '100%',
        });
      }

      // 3. Generate the PPTX file as a buffer
      const pptxBuffer = await pptx.write({ outputType: 'buffer' }) as Buffer;

      // 4. Upload the buffer to Supabase S3-compatible storage
      const fileName = `${city.toUpperCase()}_${doctorId}_${Date.now()}`;
      const downloadUrl = await uploadToSupabase(pptxBuffer, fileName);

      // 5. Upsert the presentation record in Firestore
      const presentationsRef = adminFirestore.collection('presentations');
      const q = presentationsRef.where('doctorId', '==', doctorId);
      const snapshot = await q.get();

      const presentationData = {
          doctorId,
          city,
          pptUrl: downloadUrl,
          updatedAt: Timestamp.now(),
          updatedBy: adminUid,
          dirty: false,
          error: null
      };

      let presentationId: string;
      if (snapshot.empty) {
        // Create new presentation document
        const docRef = await presentationsRef.add(presentationData);
        presentationId = docRef.id;
      } else {
        // Update existing presentation document
        const docRef = snapshot.docs[0].ref;
        await docRef.update(presentationData);
        presentationId = docRef.id;
      }

      return { presentationId, pptUrl: downloadUrl };

    } catch (err: any) {
      console.error('Error in presentation generation flow:', err);
      // Also update the firestore doc with the error if possible
      try {
        const presentationsRef = adminFirestore.collection('presentations');
        const q = presentationsRef.where('doctorId', '==', doctorId);
        const snapshot = await q.get();
        if (!snapshot.empty) {
            await snapshot.docs[0].ref.update({ error: err.message, dirty: false });
        }
      } catch (firestoreError) {
          console.error("Failed to even write error state to Firestore:", firestoreError);
      }

      return { error: err.message || 'An unknown error occurred during generation.' };
    }
  }
);


// Export a wrapper function to be called from the client-side
export async function generatePresentation(input: PptGenerationInput): Promise<PptGenerationOutput> {
    return generatePresentationFlow(input);
}
