
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Loader, FileQuestion, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow, format } from 'date-fns';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { collection, query, where, Timestamp, doc } from 'firebase/firestore';
import { SaveOfflineButton } from './SaveOfflineButton';

const CACHE_NAME = 'pdf-cache-v1';

type Presentation = {
  id: string;
  doctorId: string;
  city: string;
  pdfUrl?: string;
  updatedAt: Timestamp;
  dirty: boolean;
  error?: string;
};

type Doctor = { id: string; name: string };
type UserProfile = { city: string };

type EnrichedPresentation = Presentation & {
  doctorName?: string;
  isCached: boolean | null; // null when unchecked
};

export default function OfflineManagerPage() {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const firestore = useFirestore();
  
  const userProfileRef = useMemoFirebase(
      () => (firestore && user?.uid ? doc(firestore, 'users', user.uid) : null),
      [firestore, user?.uid]
  );
  
  const { data: userProfile, isLoading: isLoadingProfile } = useDoc<UserProfile>(userProfileRef);
  const repCity = userProfile?.city;

  const presentationsQuery = useMemoFirebase(() => {
    if (!firestore || !repCity) return null;
    // We only care about presentations that are "ready"
    return query(
      collection(firestore, 'presentations'),
      where('city', '==', repCity),
      where('dirty', '==', false),
      where('error', '==', null)
    );
  }, [firestore, repCity]);

  const doctorsQuery = useMemoFirebase(() => {
    if (!firestore || !repCity) return null;
    return query(collection(firestore, 'doctors'), where('city', '==', repCity));
  }, [firestore, repCity]);
  
  const { data: presentations, isLoading: isLoadingPresentations, error: presentationsError } = useCollection<Presentation>(presentationsQuery);
  const { data: doctors, isLoading: isLoadingDoctors } = useCollection<Doctor>(doctorsQuery);
  const [enrichedData, setEnrichedData] = useState<EnrichedPresentation[]>([]);
  const [isCheckingCache, setIsCheckingCache] = useState(true);

  const isLoading = isAuthLoading || isLoadingProfile || isLoadingPresentations || isLoadingDoctors;

  const doctorsMap = useMemo(() => {
    if (!doctors) return new Map<string, string>();
    return new Map(doctors.map(doc => [doc.id, doc.name]));
  }, [doctors]);

  useEffect(() => {
    if (isLoading || !presentations) {
        // Don't start checking cache until data is loaded
        return;
    }

    async function checkAllCaches() {
        setIsCheckingCache(true);
        if (!window.caches) {
            setIsCheckingCache(false);
            return;
        }

        const cache = await caches.open(CACHE_NAME);
        const enriched = await Promise.all(
            presentations.map(async p => {
                const isCached = p.pdfUrl ? !!(await cache.match(p.pdfUrl)) : false;
                return {
                    ...p,
                    doctorName: doctorsMap.get(p.doctorId) || 'Unknown Doctor',
                    isCached,
                };
            })
        );
        setEnrichedData(enriched);
        setIsCheckingCache(false);
    }
    checkAllCaches();
  }, [presentations, doctorsMap, isLoading]);

  const presentationsToSave = useMemo(() => {
      return enrichedData.filter(p => !p.isCached && p.pdfUrl);
  }, [enrichedData]);
  
  const handleItemSaved = (pdfUrl: string) => {
    // When a button reports it has saved an item, update its state in the list
    setEnrichedData(prev => prev.map(p => p.pdfUrl === pdfUrl ? { ...p, isCached: true } : p));
  }


  if (isLoading || isCheckingCache) {
    return (
      <div className="flex h-64 w-full items-center justify-center">
        <Loader className="h-8 w-8 animate-spin" />
        <p className="ml-4 text-muted-foreground">Checking offline files...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
            <Link href="/rep">
                <ArrowLeft className="h-4 w-4" />
            </Link>
        </Button>
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Presentations to Save Offline
        </h1>
      </div>
       <Card>
        <CardHeader>
          <CardTitle>Download for Offline Access</CardTitle>
          <CardDescription>Save these presentations to your device to view them without an internet connection.</CardDescription>
        </CardHeader>
        <CardContent>
           {presentationsError ? (
                <div className="py-8 text-center text-destructive">
                    Failed to load presentations. This may be a security rule issue.
                </div>
            ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doctor Name</TableHead>
                <TableHead>Last Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {presentationsToSave.length > 0 ? (
                presentationsToSave.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">
                      {p.doctorName}
                    </TableCell>
                    <TableCell>
                      {p.updatedAt ? (
                        <span title={format(p.updatedAt.toDate(), 'PPP p')}>
                            {formatDistanceToNow(p.updatedAt.toDate(), { addSuffix: true })}
                        </span>
                      ) : 'N/A'}
                    </TableCell>
                    <TableCell className="text-right">
                       <SaveOfflineButton pdfUrl={p.pdfUrl} onSaveSuccess={handleItemSaved} />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="h-48 text-center text-muted-foreground"
                  >
                     <div className="flex flex-col items-center justify-center">
                        <FileQuestion className="h-12 w-12 text-muted-foreground/50"/>
                        <h3 className="mt-4 text-lg font-semibold">All Caught Up!</h3>
                        <p className="mt-1 text-sm">
                           All available presentations have been saved for offline use.
                        </p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
