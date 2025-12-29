'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';

const allSlides = Array.from({ length: 36 }, (_, i) => ({
  id: `slide-${i + 1}`,
  number: i + 1,
  url: `https://placehold.co/1920x1080/000000/FFF?text=Slide+${i + 1}`,
  medicineName: `Glimiprex ${i % 3 + 1}mg`, // Example medicine name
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
                className="group relative flex flex-col items-center justify-center gap-2 overflow-hidden rounded-lg border bg-card p-4 text-center"
              >
                <div className="relative h-12 w-20 overflow-hidden rounded-md">
                  <img
                    src={slide.url}
                    alt={`Slide ${slide.number}`}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-primary/30" />
                </div>

                <div className="flex flex-col">
                  <h3 className="text-sm font-semibold">{slide.medicineName}</h3>
                  <p className="text-xs text-muted-foreground">
                    Template: Slide {slide.number}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
