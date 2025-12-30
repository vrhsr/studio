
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
import { HeartPulse, Users, Loader, PlusCircle, Building } from 'lucide-react';
import { useCollection } from '@/firebase/firestore/use-collection';
import {
  collection,
  query,
  where,
  addDoc,
  CollectionReference,
} from 'firebase/firestore';
import { useFirestore, useMemoFirebase } from '@/firebase';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import React, { useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

type City = { id: string; name: string };
type Doctor = { id: string; city: string };
type Rep = { id:string; city: string; role: string };

function AddCityDialog({
  citiesCollection,
}: {
  citiesCollection: CollectionReference | null;
}) {
  const [cityName, setCityName] = React.useState('');
  const [isOpen, setIsOpen] = React.useState(false);
  const { toast } = useToast();

  const handleAddCity = async () => {
    if (!cityName.trim() || !citiesCollection) return;
    const finalCityName = cityName.trim().toUpperCase();
    try {
      addDoc(citiesCollection, { name: finalCityName }).catch(error => {
        console.error('Error adding city: ', error);
        toast({
          variant: 'destructive',
          title: 'Error Adding City',
          description: 'Could not add the city. Check console for details.',
        });
        if (error.message?.includes('permission-denied') || error.message?.includes('insufficient permissions')) {
          const contextualError = new FirestorePermissionError({
            operation: 'create',
            path: citiesCollection.path,
            requestResourceData: { name: finalCityName },
          });
          errorEmitter.emit('permission-error', contextualError);
        }
      });

      toast({
        title: 'City Added',
        description: `Successfully added "${finalCityName}" to the list of cities.`,
      });
      setCityName('');
      setIsOpen(false);
    } catch (error) {
       console.error('Unexpected error in handleAddCity: ', error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add City
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New City</DialogTitle>
          <DialogDescription>
            Enter the name of the new city to make it available for doctors and
            representatives. It will be saved in uppercase.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="city-name">City Name</Label>
          <Input
            id="city-name"
            value={cityName}
            onChange={(e) => setCityName(e.target.value)}
            placeholder="e.g., CHENNAI"
          />
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button onClick={handleAddCity} disabled={!cityName.trim()}>
            Add City
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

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
    () =>
      firestore
        ? query(collection(firestore, 'users'), where('role', '==', 'rep'))
        : null,
    [firestore]
  );

  // Fetch data from collections
  const { data: cities, isLoading: isLoadingCities, error: citiesError } = useCollection<
    Omit<City, 'id'>
  >(citiesCollection);
  const { data: doctors, isLoading: isLoadingDoctors } =
    useCollection<Doctor>(doctorsCollection);
  const { data: reps, isLoading: isLoadingReps } =
    useCollection<Rep>(repsCollection);

  const isLoading = isLoadingCities || isLoadingDoctors || isLoadingReps;

  const cityData = useMemo(() => {
    if (!cities || !doctors || !reps) return [];

    return cities.map((city) => {
      const cityDoctors = doctors.filter((d) => d.city === city.name).length;
      const cityReps = reps.filter((r) => r.city === city.name).length;
      return {
        id: city.id,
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
        <p className="ml-4 text-muted-foreground">Loading cities...</p>
      </div>
    );
  }
  
  if (citiesError) {
      // Error is already thrown by the useCollection hook, but we can show a UI message too.
      return (
        <div className="flex h-64 items-center justify-center text-center text-destructive">
            There was an error fetching the cities. <br />
            This is likely a Firestore security rule issue. Please check the console for details.
        </div>
      )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Manage Cities
        </h1>
        <AddCityDialog citiesCollection={citiesCollection} />
      </div>

      {cityData.length === 0 ? (
          <Card className="text-center">
              <CardHeader>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary">
                    <Building className="h-6 w-6 text-muted-foreground"/>
                  </div>
              </CardHeader>
              <CardContent>
                  <h3 className="text-xl font-semibold">No Cities Found</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                      Your `/cities` collection in Firestore appears to be empty.
                  </p>
                  <p className="text-sm text-muted-foreground">
                      Click the "Add City" button to add your first city.
                  </p>
              </CardContent>
          </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-2">
            {cityData.map((city) => (
            <Card key={city.id}>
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
      )}
    </div>
  );
}
