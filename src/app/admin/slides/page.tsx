'use client';

import React, { useMemo } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Lock } from 'lucide-react';

type Slide = {
  id: string;
  number: number;
  url: string;
  medicineName: string;
};

// Generate a static list of 36 standard slides
const allSlides: Slide[] = Array.from({ length: 36 }, (_, i) => ({
  id: `slide-${i + 1}`,
  number: i + 1,
  url: `https://picsum.photos/seed/${i + 1}/1920/1080`,
  medicineName: `Standard Slide ${i + 1}`,
}));

export default function SlidesPage() {
  const sortedSlides = useMemo(() => {
    // Simple sort by number, as they are all standard
    return allSlides.sort((a, b) => a.number - b.number);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Slides Library
        </h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Master Slide Templates</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {sortedSlides.map((slide) => (
              <div
                key={slide.id}
                className="group relative aspect-[16/9] w-full overflow-hidden rounded-lg border bg-card text-center transition-all"
              >
                <img
                  src={slide.url}
                  alt={`Slide ${slide.number}`}
                  className="h-full w-full object-cover"
                  data-ai-hint="presentation slide"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

                <div className="absolute bottom-2 left-2 text-left text-white">
                  <p className="text-sm font-bold">{slide.medicineName}</p>
                </div>

                <div className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-background/80 text-sm font-bold text-foreground">
                  {slide.number}
                </div>

                <div
                  className="absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-full bg-secondary/80 text-secondary-foreground"
                  title="This slide is standard and cannot be edited."
                >
                  <Lock className="h-3 w-3" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
