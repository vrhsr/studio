
'use server';

import { z } from 'zod';
import { adminFirestore } from '@/lib/firebaseAdmin';
import { allSlides } from '@/lib/slides';
import { Timestamp } from 'firebase-admin/firestore';
import { PDFDocument } from 'pdf-lib';
import fetch from 'node-fetch';
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

// Define the input schema for the generation action
const PdfGenerationInputSchema = z.object({
  doctorId: z.string(),
  doctorName: z.string(),
  city: z.string(),
  selectedSlides: z.array(z.number()),
  adminUid: z.string(),
});

type PdfGenerationInput = z.infer<typeof PdfGenerationInputSchema>;


const s3 = new S3Client({
  forcePathStyle: true,
  region: process.env.SUPABASE_S3_REGION!,
  endpoint: process.env.SUPABASE_S3_ENDPOINT!,
  credentials: {
    accessKeyId: process.env.SUPABASE_S3_ACCESS_KEY_ID!,
    secretAccessKey: process.env.SUPABASE_S3_SECRET_ACCESS_KEY!,
  },
});


export async function uploadToSupabase(fileBuffer: Buffer, fileName: string): Promise<string> {
  const bucket = process.env.SUPABASE_S3_BUCKET!;
  const key = `${fileName}.pdf`;

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: fileBuffer,
      ContentType: "application/pdf",
    })
  );

  return `${process.env.SUPABASE_STORAGE_URL}/storage/v1/object/public/${bucket}/${key}`;
}


/**
 * Server Action to generate a presentation PDF, upload it, and update Firestore.
 */
export const generateAndUpsertPresentation = async (input: PdfGenerationInput) => {
  const validation = PdfGenerationInputSchema.safeParse(input);
  if (!validation.success) {
    return { error: `Invalid input: ${validation.error.flatten().fieldErrors}` };
  }

  const { doctorId, doctorName, city, selectedSlides, adminUid } = validation.data;

  try {
    if (selectedSlides.length === 0) {
      throw new Error('No slides were selected for the presentation.');
    }
    
    // 1. Create a new PDF document
    const pdfDoc = await PDFDocument.create();

    // 2. Add selected slides to the presentation
    const slidesToAdd = allSlides.filter(slide => selectedSlides.includes(slide.number)).sort((a,b) => a.number - b.number);
    
    for (const slide of slidesToAdd) {
      const imgBytes = await fetch(slide.url).then(res => res.arrayBuffer());
      let img;
      if (slide.url.endsWith('.png')) {
          img = await pdfDoc.embedPng(imgBytes);
      } else {
          img = await pdfDoc.embedJpg(imgBytes);
      }

      // Use a standard 16:9 aspect ratio, e.g., 1280x720
      const page = pdfDoc.addPage([1280, 720]);
      page.drawImage(img, {
        x: 0,
        y: 0,
        width: 1280,
        height: 720,
      });
    }

    // 3. Generate the PDF file as a buffer
    const pdfBytes = await pdfDoc.save();

    // 4. Upload the buffer to Supabase S3-compatible storage
    const safeDoctorName = doctorName.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_');
    const fileName = `${city.toUpperCase()}_${safeDoctorName}_${Date.now()}`;
    const downloadUrl = await uploadToSupabase(Buffer.from(pdfBytes), fileName);

    // 5. Upsert the presentation record in Firestore
    const presentationsRef = adminFirestore.collection('presentations');
    const q = presentationsRef.where('doctorId', '==', doctorId);
    const snapshot = await q.get();

    const presentationData = {
        doctorId,
        city,
        pdfUrl: downloadUrl,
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

    return { presentationId, pdfUrl: downloadUrl };

  } catch (err: any) {
    console.error('Error in presentation generation action:', err);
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
};
