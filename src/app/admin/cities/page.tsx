'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { CITIES } from '@/lib/cities';
import { Building } from 'lucide-react';

export default function CitiesPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-headline text-3xl font-bold tracking-tight">
        Manage Cities
      </h1>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {CITIES.map((city) => (
          <Card key={city} className="flex flex-col justify-between">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{city}</CardTitle>
              <Building className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">Territory</div>
              <p className="text-xs text-muted-foreground">
                Manage doctors and reps
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
