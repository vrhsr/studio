'use server';

/**
 * @fileOverview A flow to automatically generate a real PPTX file and upload it to Firebase Storage.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import PptxGenJS from 'pptxgenjs';
import { adminStorage } from '@/lib/firebaseAdmin';
import { v4 as uuidv4 } from 'uuid';
import https from 'https';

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
      // ⛔️ DO NOT SET pres.layout — this is what caused UNKNOWN-LAYOUT
      const pres = new PptxGenJS();

      // 2️⃣ Add slides
      for (const url of slideUrls) {
        try {
          console.log(`📸 Fetching: ${url}`);
          const response = await fetch(url, { agent: httpsAgent });
          if (!response.ok) throw new Error(`HTTP ${response.status} - ${response.statusText}`);

          const buffer = Buffer.from(await response.arrayBuffer());
          const slide = pres.addSlide(); // default layout, safe
          slide.addImage({ data: buffer, x: 0, y: 0, w: '100%', h: '100%' });

        } catch (err: any) {
          console.error(`❌ Image failed: ${url}`, err);
          const slide = pres.addSlide();
          slide.addText(
            `⚠️ Failed to load image\n${url}\n${err.message}`,
            { x: 0.5, y: 0.5, w: 9, h: 5, color: 'FF0000', align: 'center' }
          );
        }
      }

      // 3️⃣ Generate file
      const pptxBuffer = await pres.write('nodebuffer');
      console.log('📄 PPTX buffer created.');

      // 4️⃣ Upload to Firebase Storage
      const bucket = adminStorage.bucket();
      const filename = `presentations/${doctorId}-${uuidv4()}.pptx`;
      const file = bucket.file(filename);

      await file.save(pptxBuffer, {
        metadata: {
          contentType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        },
      });

      console.log(`📤 Uploaded to Firebase: ${filename}`);

      // 5️⃣ Public URL
      const [publicUrl] = await file.getSignedUrl({
        action: 'read',
        expires: '03-09-2491',
      });

      console.log(`🌐 URL: ${publicUrl}`);
      return { pptUrl: publicUrl };

    } catch (error: any) {
      console.error('💥 PPT GENERATION ERROR:', error);
      throw new Error(`PPT Generation Failed: ${error.message}`);
    }
  }
);
