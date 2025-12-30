'use server';

import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import 'dotenv/config';

const REQUIRED_ENV = [
  "SUPABASE_S3_REGION",
  "SUPABASE_S3_ENDPOINT",
  "SUPABASE_S3_ACCESS_KEY_ID",
  "SUPABASE_S3_SECRET_ACCESS_KEY",
  "SUPABASE_S3_BUCKET",
  "SUPABASE_STORAGE_URL"
];

for (const key of REQUIRED_ENV) {
  if (!process.env[key]) throw new Error(`Missing env variable: ${key}`);
}

const s3 = new S3Client({
  forcePathStyle: true,
  region: process.env.SUPABASE_S3_REGION,
  endpoint: process.env.SUPABASE_S3_ENDPOINT, // FIXED
  credentials: {
    accessKeyId: process.env.SUPABASE_S3_ACCESS_KEY_ID!, // FIXED
    secretAccessKey: process.env.SUPABASE_S3_SECRET_ACCESS_KEY!,
  },
});

export async function uploadToSupabase(fileBuffer: Buffer, fileName: string): Promise<string> {
  const bucket = process.env.SUPABASE_S3_BUCKET!;
  const key = `${fileName}.pptx`;

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: fileBuffer,
      ContentType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    })
  );

  return `${process.env.SUPABASE_STORAGE_URL}/storage/v1/object/public/${bucket}/${key}`;
}
