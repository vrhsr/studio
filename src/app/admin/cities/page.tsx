'use client';

import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { CITIES } from '@/lib/cities';
import { Button } from '@/components/ui/button';
import { HeartPulse, Users } from 'lucide-react';

const cityData = [
  { name: 'HOSUR', doctors: 43, reps: 12 },
  { name: 'SALEM', doctors: 27, reps: 7 },
  { name: 'DHARMAPURI', doctors: 19, reps: 5 },
  { name: 'KALLAKURICHI', doctors: 11, reps: 4 },
];

export default function CitiesPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-headline text-3xl font-bold tracking-tight">
        Manage Cities
      </h1>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-2">
        {cityData.map((city) => (
          <Card key={city.name}>
            <CardHeader>
              <CardTitle className="font-headline text-2xl">
                {city.name}
              </CardTitle>
              <CardDescription>
                Territory management for {city.name}.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3 rounded-lg border p-4">
                <HeartPulse className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Doctors</p>
                  <p className="text-2xl font-bold">{city.doctors}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-lg border p-4">
                <Users className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Reps</p>
                  <p className="text-2xl font-bold">{city.reps}</p>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex gap-2">
              <Button asChild>
                <Link href={`/admin/doctors?city=${city.name}`}>
                  Manage Doctors
                </Link>
              </Button>
              <Button variant="secondary" asChild>
                <Link href={`/admin/reps?city=${city.name}`}>Manage Reps</Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
