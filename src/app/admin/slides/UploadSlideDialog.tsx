'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { uploadFile } from '@/firebase/storage';
import { addDoc, collection } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Loader, UploadCloud } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

interface UploadSlideDialogProps {
  children: React.ReactNode;
  onSlideUploaded: () => void;
}

export function UploadSlideDialog({
  children,
  onSlideUploaded,
}: UploadSlideDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [medicineName, setMedicineName] = useState('');
  const [slideNumber, setSlideNumber] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);

  const firestore = useFirestore();
  const { toast } = useToast();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file || !medicineName || !slideNumber || !firestore) {
      toast({
        variant: 'destructive',
        title: 'Missing Fields',
        description: 'Please select a file, enter a medicine name, and provide a slide number.',
      });
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const fileExtension = file.name.split('.').pop();
      const fileName = `${uuidv4()}.${fileExtension}`;
      const storagePath = `slides/${fileName}`;

      const { downloadURL } = await uploadFile(
        file,
        storagePath,
        setUploadProgress
      );

      const slidesCollection = collection(firestore, 'slides');
      await addDoc(slidesCollection, {
        medicineName,
        number: parseInt(slideNumber, 10),
        url: downloadURL,
        storagePath,
      });

      onSlideUploaded();
      setIsOpen(false);
      resetForm();
    } catch (error: any) {
      console.error('Failed to upload slide:', error);
      toast({
        variant: 'destructive',
        title: 'Upload Failed',
        description: error.message || 'An unknown error occurred during upload.',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const resetForm = () => {
    setFile(null);
    setMedicineName('');
    setSlideNumber('');
    setUploadProgress(0);
  };
  
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      resetForm();
    }
    setIsOpen(open);
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upload a New Slide</DialogTitle>
          <DialogDescription>
            Select an image file and provide the details for the new master
            slide template.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="medicineName">Medicine Name</Label>
            <Input
              id="medicineName"
              placeholder="e.g., BROLINCTUS-LS"
              value={medicineName}
              onChange={(e) => setMedicineName(e.target.value)}
              disabled={isUploading}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="slideNumber">Slide Number</Label>
            <Input
              id="slideNumber"
              type="number"
              placeholder="e.g., 27"
              value={slideNumber}
              onChange={(e) => setSlideNumber(e.target.value)}
              disabled={isUploading}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="slideImage">Slide Image</Label>
            <Input
              id="slideImage"
              type="file"
              accept="image/jpeg, image/png, image/jpg"
              onChange={handleFileChange}
              disabled={isUploading}
            />
          </div>
          {isUploading && (
            <div className="space-y-1">
              <Label>Uploading...</Label>
              <div className="w-full bg-muted rounded-full h-2.5">
                <div className="bg-primary h-2.5 rounded-full" style={{ width: `${uploadProgress}%` }}></div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={isUploading}>Cancel</Button>
          </DialogClose>
          <Button onClick={handleUpload} disabled={isUploading || !file || !medicineName || !slideNumber}>
            {isUploading ? (
              <>
                <Loader className="mr-2 h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : (
              'Save & Upload'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
