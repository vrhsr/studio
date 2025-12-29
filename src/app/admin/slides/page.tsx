'use client';

import React, { useMemo, useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader, Trash2, Lock, UploadCloud } from 'lucide-react';
import { useCollection } from '@/firebase/firestore/use-collection';
import { collection, doc, deleteDoc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { useMemoFirebase } from '@/firebase/provider';
import { deleteFile } from '@/firebase/storage';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { UploadSlideDialog } from './UploadSlideDialog';

type Slide = {
  id: string;
  number: number;
  url: string;
  medicineName: string;
  storagePath: string;
};

const DEFAULT_SLIDE_MEDICINE_NAME = 'BROLINCTUS-LS';
const BROSILENTUS_SLIDE_MEDICINE_NAME = 'BROSILENTUS';

export default function SlidesPage() {
  const firestore = useFirestore();
  const { toast } = useToast();

  const slidesCollection = useMemoFirebase(
    () => (firestore ? collection(firestore, 'slides') : null),
    [firestore]
  );

  const {
    data: slides,
    isLoading,
    error,
    forceRefetch,
  } = useCollection<Omit<Slide, 'id'>>(slidesCollection);
  
  const brosilentusSlideImage = PlaceHolderImages.find(img => img.id === 'brosilentus-slide');

  const allSlides = useMemo(() => {
    const dbSlides = slides ? [...slides] : [];
    
    if (brosilentusSlideImage && !dbSlides.some(s => s.medicineName === BROSILENTUS_SLIDE_MEDICINE_NAME)) {
      dbSlides.push({
        id: 'brosilentus-hardcoded',
        number: 99, 
        url: brosilentusSlideImage.imageUrl,
        medicineName: BROSILENTUS_SLIDE_MEDICINE_NAME,
        storagePath: '',
      });
    }

    return dbSlides;
  }, [slides, brosilentusSlideImage]);

  const sortedSlides = useMemo(() => {
    if (!allSlides) return [];

    const defaultSlide = allSlides.find(
      (s) => s.medicineName === DEFAULT_SLIDE_MEDICINE_NAME
    );
    const otherSlides = allSlides
      .filter((s) => s.medicineName !== DEFAULT_SLIDE_MEDICINE_NAME)
      .sort((a, b) => a.medicineName.localeCompare(b.medicineName));

    return defaultSlide ? [defaultSlide, ...otherSlides] : otherSlides;
  }, [allSlides]);

  const handleSlideUploaded = () => {
    toast({
      title: 'Slide Uploaded!',
      description: 'The new slide has been added to the library.',
    });
    forceRefetch();
  };

  const handleDelete = async (slide: Slide) => {
    if (!firestore || slide.id === 'brosilentus-hardcoded' || slide.medicineName === DEFAULT_SLIDE_MEDICINE_NAME) {
         toast({
            variant: 'destructive',
            title: 'Delete Not Supported',
            description: `This slide is part of the core application data and cannot be deleted.`,
        });
        return;
    };
    try {
      await deleteDoc(doc(firestore, 'slides', slide.id));
      if (slide.storagePath) {
        await deleteFile(slide.storagePath);
      }
      toast({
        title: 'Slide Deleted',
        description: `Slide ${slide.number} has been removed.`,
      });
      forceRefetch();
    } catch (e: any) {
      console.error(e);
      toast({
        variant: 'destructive',
        title: 'Error Deleting Slide',
        description:
          e.message || 'There was a problem deleting the slide.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Slides Library
        </h1>
        <UploadSlideDialog onSlideUploaded={handleSlideUploaded}>
          <Button>
            <UploadCloud className="mr-2 h-4 w-4" />
            Upload Slide
          </Button>
        </UploadSlideDialog>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Master Slide Templates</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          {isLoading && (
            <div className="flex justify-center items-center py-10">
              <Loader className="h-8 w-8 animate-spin" />
            </div>
          )}
          {error && (
            <p className="text-center text-destructive">
              Error loading slides. You may not have permission to view them.
            </p>
          )}
          {!isLoading && !error && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {sortedSlides.map((slide) => {
                const isDefaultSlide =
                  slide.medicineName === DEFAULT_SLIDE_MEDICINE_NAME;
                return (
                  <div
                    key={slide.id}
                    className="group relative aspect-[16/9] w-full overflow-hidden rounded-lg border bg-card text-center transition-all hover:border-primary/50 hover:shadow-md"
                  >
                    <img
                      src={slide.url}
                      alt={`Slide ${slide.number}`}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

                    <div className="absolute bottom-2 left-2 text-left text-white">
                      <p className="text-sm font-bold">{slide.medicineName}</p>
                    </div>

                    <div className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-background/80 text-sm font-bold text-foreground">
                      {slide.number}
                    </div>

                    {isDefaultSlide ? (
                      <div
                        className="absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-full bg-secondary/80 text-secondary-foreground"
                        title="This slide cannot be deleted."
                      >
                        <Lock className="h-3 w-3" />
                      </div>
                    ) : (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="destructive"
                            size="icon"
                            className="absolute top-2 left-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete slide {slide.number}{' '}
                              ({slide.medicineName}) and its image from storage.
                              This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(slide)}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
