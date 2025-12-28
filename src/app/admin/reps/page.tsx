'use client';

import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users } from 'lucide-react';
import { CITIES } from '@/lib/cities';

const cityData = [
  { name: 'HOSUR', reps: 12 },
  { name: 'SALEM', reps: 7 },
  { name: 'DHARMAPURI', reps: 5 },
  { name: 'KALLAKURICHI', reps: 4 },
];

export default function RepsPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-headline text-3xl font-bold tracking-tight">
        Manage Representatives by City
      </h1>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-2">
        {cityData.map((city) => (
          <Card key={city.name}>
            <CardHeader>
              <CardTitle className="font-headline text-2xl">
                {city.name}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
               <div className="flex items-center gap-3 rounded-lg border p-4">
                <Users className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Representatives</p>
                  <p className="text-2xl font-bold">{city.reps}</p>
                </div>
              </div>
               <Button asChild className="w-full">
                <Link href={`/admin/reps/${city.name}`}>
                  Manage Reps
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
