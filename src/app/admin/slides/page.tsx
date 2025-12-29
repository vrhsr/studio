'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';

const allSlides = Array.from({ length: 36 }, (_, i) => ({
  id: `slide-${i + 1}`,
  number: i + 1,
  url: `https://placehold.co/1920x1080/000000/FFF?text=Slide+${i + 1}`,
}));

export default function SlidesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Slides Library
        </h1>
        <p className="text-muted-foreground">
          Master slide templates for presentations.
        </p>
      </div>
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {allSlides.map((slide) => (
              <div
                key={slide.id}
                className="group relative aspect-[16/9] w-full overflow-hidden rounded-lg border bg-card text-center transition-all hover:border-primary/50 hover:shadow-md"
              >
                <img
                  src={slide.url}
                  alt={`Slide ${slide.number}`}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-background/80 text-sm font-bold text-foreground">
                  {slide.number}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
