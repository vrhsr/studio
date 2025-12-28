'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { LogOut, Stethoscope } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function RepLayout({ children }: { children: React.ReactNode }) {
  const repAvatar = PlaceHolderImages.find((img) => img.id === 'rep-avatar');
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-background/80 px-4 backdrop-blur-sm lg:px-6">
        <Link href="/rep" className="flex items-center gap-2">
          <Stethoscope className="h-6 w-6 text-primary" />
          <span className="font-headline text-lg font-bold">
            SPICASG Portal
          </span>
        </Link>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm font-semibold">Rahul Kumar</p>
            <p className="text-xs text-muted-foreground">City: Hosur</p>
          </div>
          <Avatar>
            <AvatarImage
              src={repAvatar?.imageUrl}
              data-ai-hint={repAvatar?.imageHint}
            />
            <AvatarFallback>RK</AvatarFallback>
          </Avatar>
          <Button variant="ghost" size="icon" asChild>
            <Link href="/">
              <LogOut className="h-5 w-5" />
            </Link>
          </Button>
        </div>
      </header>
      <main className="flex-1 bg-background">
        <div className="container mx-auto p-4 md:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
