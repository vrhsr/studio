'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UploadCloud } from 'lucide-react';
import { Input } from '@/components/ui/input';

const allSlides = Array.from({ length: 36 }, (_, i) => ({
  id: `slide-${i + 1}`,
  number: i + 1,
  url: `https://placehold.co/1920x1080/000000/FFF?text=Slide+${i + 1}`,
  name: `slide_${i + 1}.jpg`,
}));

export default function SlidesPage() {
  const fileInputRefs = React.useRef<(HTMLInputElement | null)[]>([]);

  const handleReplaceClick = (index: number) => {
    fileInputRefs.current[index]?.click();
  };

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>,
    slideNumber: number
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      console.log(`Replacing slide ${slideNumber} with file:`, file.name);
      // Here you would add your Firebase Storage upload logic
      // e.g., uploadFile(file, `slides-library/slide_${slideNumber}.jpg`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Slides Library
        </h1>
        <p className="text-muted-foreground">
          Manage your 36 master slide templates.
        </p>
      </div>
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {allSlides.map((slide, index) => (
              <div
                key={slide.id}
                className="group relative aspect-video overflow-hidden rounded-lg border"
              >
                <img
                  src={slide.url}
                  alt={`Slide ${slide.number}`}
                  className="h-full w-full object-cover transition-transform group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-2 text-white">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">
                      Slide {slide.number}
                    </h3>
                    <Button
                      size="sm"
                      variant="secondary"
                      className="h-7 text-xs"
                      onClick={() => handleReplaceClick(index)}
                    >
                      <UploadCloud className="mr-1.5 h-3 w-3" />
                      Replace
                    </Button>
                    <Input
                      type="file"
                      accept="image/jpeg"
                      className="hidden"
                      ref={(el) => (fileInputRefs.current[index] = el)}
                      onChange={(e) => handleFileChange(e, slide.number)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
