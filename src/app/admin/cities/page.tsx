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
import { Button } from '@/components/ui/button';
import { HeartPulse, Users, Loader } from 'lucide-react';
import { useCollection } from '@/firebase/firestore/use-collection';
import { collection, query, where } from 'firebase/firestore';
import { useFirestore, useMemoFirebase } from '@/firebase';

type City = { id: string; name: string };
type Doctor = { id: string; city: string };
type Rep = { id: string; city: string; role: string };

export default function CitiesPage() {
  const firestore = useFirestore();

  // Memoize collections to prevent re-renders
  const citiesCollection = useMemoFirebase(
    () => (firestore ? collection(firestore, 'cities') : null),
    [firestore]
  );
  const doctorsCollection = useMemoFirebase(
    () => (firestore ? collection(firestore, 'doctors') : null),
    [firestore]
  );
  const repsCollection = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'users'), where('role', '==', 'rep')) : null),
    [firestore]
  );
  
  // Fetch data from collections
  const { data: cities, isLoading: isLoadingCities } = useCollection<Omit<City, 'id'>>(citiesCollection);
  const { data: doctors, isLoading: isLoadingDoctors } = useCollection<Doctor>(doctorsCollection);
  const { data: reps, isLoading: isLoadingReps } = useCollection<Rep>(repsCollection);

  const isLoading = isLoadingCities || isLoadingDoctors || isLoadingReps;
  
  const cityData = useMemoFirebase(() => {
    if (!cities || !doctors || !reps) return [];

    return cities.map(city => {
      const cityDoctors = doctors.filter(d => d.city === city.name).length;
      const cityReps = reps.filter(r => r.city === city.name).length;
      return {
        name: city.name,
        doctors: cityDoctors,
        reps: cityReps,
      };
    });
  }, [cities, doctors, reps]);

  if (isLoading) {
    return (
        <div className="flex h-64 items-center justify-center">
            <Loader className="h-12 w-12 animate-spin text-primary" />
        </div>
    );
  }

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
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
