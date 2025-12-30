'use server';

/**
 * @fileOverview A flow to automatically generate a real PPTX file and upload it to Supabase Storage.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import PptxGenJS from 'pptxgenjs';
import { v4 as uuidv4 } from 'uuid';
import https from 'https';
import { uploadToSupabase } from '@/lib/supabase';

const httpsAgent = new https.Agent({ keepAlive: true });

const AutoGeneratePPTInputSchema = z.object({
  doctorId: z.string(),
  slideUrls: z.array(z.string().url()),
});
export type AutoGeneratePPTInput = z.infer<typeof AutoGeneratePPTInputSchema>;

const AutoGeneratePPTOutputSchema = z.object({
  pptUrl: z.string().url(),
});
export type AutoGeneratePPTOutput = z.infer<typeof AutoGeneratePPTOutputSchema>;

export async function autoGeneratePPT(input: AutoGeneratePPTInput) {
  return autoGeneratePPTFlow(input);
}

const autoGeneratePPTFlow = ai.defineFlow(
  {
    name: 'autoGeneratePPTFlow',
    inputSchema: AutoGeneratePPTInputSchema,
    outputSchema: AutoGeneratePPTOutputSchema,
  },
  async ({ doctorId, slideUrls }) => {
    console.log(`🚀 Starting PPT generation for: ${doctorId}`);

    try {
      const pres = new PptxGenJS();
      pres.layout = '16x9';

      for (const url of slideUrls) {
        try {
          console.log(`📸 Fetching: ${url}`);
          const response = await fetch(url, { agent: httpsAgent });
          if (!response.ok) throw new Error(`HTTP ${response.status} - ${response.statusText}`);
          
          const arrayBuffer = await response.arrayBuffer();
          const imageBuffer = Buffer.from(arrayBuffer);

          const slide = pres.addSlide();
          slide.addImage({ data: imageBuffer, x: 0, y: 0, w: '100%', h: '100%' });

        } catch (err: any) {
          console.error(`❌ Image failed: ${url}`, err);
          const slide = pres.addSlide();
          slide.addText(
            `⚠️ Failed to load image\n${url}\n${err.message}`,
            { x: 0.5, y: 0.5, w: 9, h: 5, color: 'FF0000', align: 'center' }
          );
        }
      }

      const pptxBuffer = await pres.write('nodebuffer');
      console.log('📄 PPTX buffer created.');

      // Upload to Supabase Storage
      const filename = `presentations/${doctorId}-${uuidv4()}`;
      const publicUrl = await uploadToSupabase(pptxBuffer, filename);

      console.log(`🌐 Supabase URL: ${publicUrl}`);
      return { pptUrl: publicUrl };

    } catch (error: any) {
      console.error('💥 PPT GENERATION/UPLOAD ERROR:', error);
      throw new Error(`PPT Generation/Upload Failed: ${error.message}`);
    }
  }
);
