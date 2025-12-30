
'use server';

/**
 * @fileOverview A flow to automatically generate a real PPTX file and upload it to Firebase Storage.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import pptxgen from 'pptxgenjs';
import { adminStorage } from '@/lib/firebaseAdmin';
import { v4 as uuidv4 } from 'uuid';
import fetch from 'node-fetch';

const AutoGeneratePPTInputSchema = z.object({
  doctorId: z.string().describe('The ID of the doctor to generate the PPT for.'),
  slideUrls: z.array(z.string().url()).describe('An array of slide image URLs to include in the PPT.'),
});
export type AutoGeneratePPTInput = z.infer<typeof AutoGeneratePPTInputSchema>;

const AutoGeneratePPTOutputSchema = z.object({
  pptUrl: z.string().url().describe('The public URL of the generated PPT file in Firebase Storage.'),
});
export type AutoGeneratePPTOutput = z.infer<typeof AutoGeneratePPTOutputSchema>;

export async function autoGeneratePPT(input: AutoGeneratePPTInput): Promise<AutoGeneratePPTOutput> {
  return autoGeneratePPTFlow(input);
}

const autoGeneratePPTFlow = ai.defineFlow(
  {
    name: 'autoGeneratePPTFlow',
    inputSchema: AutoGeneratePPTInputSchema,
    outputSchema: AutoGeneratePPTOutputSchema,
  },
  async ({ doctorId, slideUrls }) => {
    console.log(`Starting PPT generation for doctor: ${doctorId}`);

    try {
      // 1. Create a new presentation
      const pres = new pptxgen();
      pres.layout = '16x9'; // Set the presentation layout to 16:9 widescreen
      
      // 2. Fetch each image and add it to the presentation
      for (const url of slideUrls) {
        try {
          console.log(`Fetching image: ${url}`);
          const response = await fetch(url);
          if (!response.ok) {
            throw new Error(`Failed to fetch image ${url}: ${response.statusText}`);
          }
          const imageBuffer = await response.arrayBuffer();
          // Convert ArrayBuffer to base64 string for pptxgenjs
          const imageBase64 = Buffer.from(imageBuffer).toString('base64');
          
          const slide = pres.addSlide();
          slide.addImage({
            data: `data:image/jpeg;base64,${imageBase64}`,
            x: 0, y: 0, w: '100%', h: '100%',
          });
           console.log(`Added slide for image: ${url}`);
        } catch (imageError: any) {
           console.error(`Error processing image ${url}:`, imageError);
           // Add a slide with an error message
           const slide = pres.addSlide();
           slide.addText(`Error loading image:\n${url}\n\n${imageError.message}`, {
             x: 0.5, y: 0.5, w: '90%', h: '90%', color: 'FF0000', align: 'center',
           });
        }
      }

      // 3. Generate the PPTX file as a blob
      const pptxBlob = await pres.write({ outputType: 'blob' }) as Blob;
      console.log('PPTX blob generated successfully.');
      
      // Convert Blob to Buffer for upload
      const pptxBuffer = Buffer.from(await pptxBlob.arrayBuffer());


      // 4. Upload the buffer to Firebase Storage
      const bucket = adminStorage.bucket();
      const fileName = `presentations/${doctorId}-${new Date().toISOString()}.pptx`;
      const file = bucket.file(fileName);

      await file.save(pptxBuffer, {
        metadata: {
          contentType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        },
      });
      console.log(`File uploaded to Firebase Storage at: ${fileName}`);

      // 5. Get the public URL for the uploaded file
      const [publicUrl] = await file.getSignedUrl({
        action: 'read',
        expires: '03-09-2491', // A very long time in the future
      });
      console.log(`Generated public URL: ${publicUrl}`);

      return {
        pptUrl: publicUrl,
      };

    } catch (error: any) {
       console.error('Failed to generate or upload PPTX:', error);
       if (error.code === 'storage/unauthorized' || error.message?.includes('IAM')) {
          throw new Error('PPT Generation Failed: The backend lacks permission to write to Firebase Storage. Please ensure the service account has the "Storage Object Admin" IAM role.');
       }
       throw new Error(`PPT Generation Failed: ${error.message}`);
    }
  }
);
