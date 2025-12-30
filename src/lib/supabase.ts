'use server';

import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

// Ensure environment variables are loaded
import 'dotenv/config';

if (
  !process.env.SUPABASE_S3_REGION ||
  !process.env.SUPABASE_S3_ENDPOINT ||
  !process.env.SUPabase_S3_ACCESS_KEY_ID ||
  !process.env.SUPABASE_S3_SECRET_ACCESS_KEY ||
  !process.env.SUPABASE_S3_BUCKET ||
  !process.env.SUPABASE_STORAGE_URL
) {
  throw new Error("Supabase S3 environment variables are not fully configured.");
}


const s3 = new S3Client({
  forcePathStyle: true,
  region: process.env.SUPABASE_S3_REGION,
  endpoint: `${process.env.SUPABASE_S3_ENDPOINT}/storage/v1/s3`,
  credentials: {
    accessKeyId: process.env.SUPABASE_S3_ACCESS_KEY_ID!,
    secretAccessKey: process.env.SUPABASE_S3_SECRET_ACCESS_KEY!,
  },
});

/**
 * Uploads a file buffer to the configured Supabase S3 bucket.
 * @param fileBuffer The file content as a Buffer.
 * @param fileName The desired name for the file, without the extension.
 * @returns The public URL of the uploaded file.
 */
export async function uploadToSupabase(fileBuffer: Buffer, fileName: string): Promise<string> {
  const bucketName = process.env.SUPABASE_S3_BUCKET!;
  const key = `${fileName}.pptx`;
  
  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    Body: fileBuffer,
    ContentType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ACL: 'public-read', // Make the object publicly readable
  });

  await s3.send(command);

  // Construct the public URL
  const publicUrl = `${process.env.SUPABASE_STORAGE_URL}/storage/v1/object/public/${bucketName}/${key}`;
  return publicUrl;
}
