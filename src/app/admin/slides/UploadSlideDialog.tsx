'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useFirestore } from '@/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { uploadFile } from '@/firebase/storage';
import { v4 as uuidv4 } from 'uuid';

interface UploadSlideDialogProps {
  children: React.ReactNode;
  onSlideUploaded: () => void;
}

export default function UploadSlideDialog({
  children,
  onSlideUploaded,
}: UploadSlideDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [medicineName, setMedicineName] = useState('');
  const [slideNumber, setSlideNumber] = useState<number | ''>('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const firestore = useFirestore();
  const { toast } = useToast();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.size > 5 * 1024 * 1024) {
        // 5MB limit
        setError('File size must be less than 5MB.');
        setFile(null);
      } else {
        setFile(selectedFile);
        setError(null);
      }
    }
  };

  const resetForm = () => {
    setMedicineName('');
    setSlideNumber('');
    setFile(null);
    setError(null);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      resetForm();
    }
    setIsOpen(open);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !medicineName || slideNumber === '' || !firestore) {
      setError('Please fill out all fields and select a file.');
      return;
    }
    setError(null);
    setIsSubmitting(true);

    try {
      const fileExtension = file.name.split('.').pop();
      const fileName = `${uuidv4()}.${fileExtension}`;
      const storagePath = `slides/${fileName}`;

      // Upload file to Firebase Storage
      const { downloadURL } = await uploadFile(file, storagePath);

      // Add slide metadata to Firestore
      const slidesCollection = collection(firestore, 'slides');
      await addDoc(slidesCollection, {
        medicineName,
        number: Number(slideNumber),
        url: downloadURL,
        storagePath: storagePath, // Store path for deletion
        createdAt: new Date(),
      });

      onSlideUploaded();
      handleOpenChange(false);
    } catch (err: any) {
      console.error(err);
      toast({
        variant: 'destructive',
        title: 'Upload Failed',
        description: err.message || 'An unknown error occurred.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <div onClick={() => setIsOpen(true)}>{children}</div>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upload a New Slide</DialogTitle>
          <DialogDescription>
            Add a new master slide template to the library.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="medicineName">Medicine Name</Label>
            <Input
              id="medicineName"
              value={medicineName}
              onChange={(e) => setMedicineName(e.target.value)}
              placeholder="e.g., Glimiprex 1mg"
              required
            />
          </div>
          <div>
            <Label htmlFor="slideNumber">Slide Number</Label>
            <Input
              id="slideNumber"
              type="number"
              value={slideNumber}
              onChange={(e) =>
                setSlideNumber(
                  e.target.value === '' ? '' : Number(e.target.value)
                )
              }
              placeholder="e.g., 1"
              required
            />
          </div>
          <div>
            <Label htmlFor="slideImage">Slide Image (JPG, PNG, WebP)</Label>
            <Input
              id="slideImage"
              type="file"
              accept="image/jpeg, image/png, image/webp"
              onChange={handleFileChange}
              required
            />
            {error && <p className="text-sm text-destructive mt-1">{error}</p>}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" type="button">
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="submit"
              disabled={
                isSubmitting ||
                !file ||
                !medicineName ||
                slideNumber === ''
              }
            >
              {isSubmitting && (
                <Loader className="mr-2 h-4 w-4 animate-spin" />
              )}
              {isSubmitting ? 'Uploading...' : 'Upload and Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
