'use client';

import React, { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Download, Edit } from 'lucide-react';
import { useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { useFirestore } from '@/firebase/provider';
import { Skeleton } from '@/components/ui/skeleton';

interface Doctor {
  id: string;
  name: string;
  cityId: string;
  slides: number[];
  pptUrl: string;
  dirty: boolean;
}

const DoctorCardSkeleton = () => (
  <Card className="flex flex-col">
    <CardHeader>
      <Skeleton className="h-6 w-3/4" />
    </CardHeader>
    <CardContent className="flex-grow">
      <Skeleton className="h-4 w-1/2" />
    </CardContent>
    <CardFooter className="flex gap-2">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-10" />
    </CardFooter>
  </Card>
);

export default function RepDashboardPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  // TODO: Replace mock data with real user data from the `user` object.
  // For now, we assume the user object will have a `customClaims.city` property.
  const repCity = (user as any)?.customClaims?.city || 'HOSUR';
  const isRep = (user as any)?.customClaims?.role === 'rep';

  const doctorsQuery = useMemoFirebase(() => {
    // Wait until we have a firestore instance and the user is loaded and is a rep.
    if (!firestore || isUserLoading || !user || !isRep) return null;

    return query(
      collection(firestore, 'doctors'),
      where('cityId', '==', repCity)
    );
  }, [firestore, user, isUserLoading, isRep, repCity]);

  const {
    data: doctors,
    isLoading,
    error,
  } = useCollection<Doctor>(doctorsQuery);
  
  const getStatus = (doctor: Doctor) => {
    if (doctor.dirty) {
      return { text: 'PPT generation in progress...', color: 'text-yellow-600' };
    }
    if (doctor.pptUrl) {
      return { text: 'PPT Ready for Download', color: 'text-green-600' };
    }
    // This case might need refinement based on actual logic
    return { text: 'Pending Generation', color: 'text-muted-foreground' };
  };


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Your Doctors
        </h1>
      </div>

      {error && <p className="text-destructive">Error: {error.message}</p>}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {isLoading || isUserLoading ? (
          Array.from({ length: 4 }).map((_, i) => <DoctorCardSkeleton key={i} />)
        ) : doctors && doctors.length > 0 ? (
          doctors.map((doctor) => {
            const status = getStatus(doctor);
            return (
              <Card key={doctor.id} className="flex flex-col">
                <CardHeader>
                  <CardTitle>{doctor.name}</CardTitle>
                </CardHeader>
                <CardContent className="flex-grow">
                  <p className={`text-sm ${status.color}`}>{status.text}</p>
                </CardContent>
                <CardFooter className="flex gap-2">
                  <Button
                    className="w-full"
                    disabled={!doctor.pptUrl || doctor.dirty}
                    onClick={() => window.open(doctor.pptUrl, '_blank')}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download PPT
                  </Button>
                  <Button variant="outline" size="icon">
                    <Edit className="h-4 w-4" />
                    <span className="sr-only">Request Change</span>
                  </Button>
                </CardFooter>
              </Card>
            );
          })
        ) : (
          <p>No doctors found in your assigned city.</p>
        )}
      </div>
    </div>
  );
}
