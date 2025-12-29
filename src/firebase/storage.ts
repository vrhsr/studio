'use client';

import {
  getStorage,
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { initializeFirebase } from '@/firebase';

// This is an initialized Firebase app instance
// It is the same one used by useFirebaseApp()
const { firebaseApp } = initializeFirebase();
const storage = getStorage(firebaseApp);

interface UploadResult {
  downloadURL: string;
  storagePath: string;
}

/**
 * Uploads a file to Firebase Storage and returns the download URL.
 * @param file The file to upload.
 * @param path The path in Firebase Storage where the file should be saved.
 * @param onProgress Optional callback to track upload progress.
 * @returns A promise that resolves with the download URL and storage path.
 */
export const uploadFile = (
  file: File,
  path: string,
  onProgress?: (progress: number) => void
): Promise<UploadResult> => {
  return new Promise((resolve, reject) => {
    const storageRef = ref(storage, path);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const progress =
          (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        onProgress?.(progress);
      },
      (error) => {
        // Handle unsuccessful uploads
        console.error('Upload failed:', error);
        reject(error);
      },
      () => {
        // Handle successful uploads on complete
        getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
          resolve({ downloadURL, storagePath: path });
        });
      }
    );
  });
};

/**
 * Deletes a file from Firebase Storage.
 * @param path The full path to the file in Firebase Storage.
 * @returns A promise that resolves when the file is deleted.
 */
export const deleteFile = (path: string): Promise<void> => {
  const fileRef = ref(storage, path);
  return deleteObject(fileRef);
};
