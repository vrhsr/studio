
'use client';

import React, { useMemo, useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  FileCheck,
  Mail,
  PlusCircle,
  ArrowRight,
  Loader,
  CloudDownload
} from 'lucide-react';
import Link from 'next/link';
import { useCollection, useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where, Timestamp, doc } from 'firebase/firestore';

const CACHE_NAME = 'pdf-cache-v1';

type Request = {
  id: string;
  repId: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Timestamp;
};
type Presentation = {
  dirty: boolean;
  error?: string;
  pdfUrl?: string;
};
type UserProfile = {
  city: string;
};

export default function RepDashboardPage() {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const firestore = useFirestore();

  const [offlineCount, setOfflineCount] = useState<number | null>(null);

  const userProfileRef = useMemoFirebase(
    () => (firestore && user?.uid ? doc(firestore, 'users', user.uid) : null),
    [firestore, user?.uid]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  const repCity = userProfile?.city;
  
  const requestsQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return query(collection(firestore, 'requests'), where('repId', '==', user.uid));
  }, [firestore, user?.uid]);

  const presentationsQuery = useMemoFirebase(() => {
    if (!firestore || !repCity) return null;
    // Only fetch presentations that could be saved offline (i.e. they are ready)
    return query(collection(firestore, 'presentations'), where('city', '==', repCity), where('dirty', '==', false), where('error', '==', null));
  }, [firestore, repCity]);

  const { data: requests, isLoading: isLoadingRequests } = useCollection<Request>(requestsQuery);
  const { data: presentations, isLoading: isLoadingPresentations } = useCollection<Presentation>(presentationsQuery);
  
  useEffect(() => {
    if (!presentations || typeof window === 'undefined' || !window.caches) {
        if (presentations) setOfflineCount(0); // Browser doesn't support cache, so nothing to save
        return;
    }

    let isCancelled = false;

    async function checkOfflineStatus() {
        const cache = await caches.open(CACHE_NAME);
        let unsavedCount = 0;
        for (const p of presentations) {
            if (p.pdfUrl) {
                const match = await cache.match(p.pdfUrl);
                if (!match) {
                    unsavedCount++;
                }
            }
        }
        if (!isCancelled) {
            setOfflineCount(unsavedCount);
        }
    }

    checkOfflineStatus();

    return () => {
        isCancelled = true;
    }
  }, [presentations]);
  
  const isLoading = isAuthLoading || isProfileLoading || isLoadingRequests || isLoadingPresentations || offlineCount === null;
  
  const dashboardStats = useMemo(() => {
    const pendingRequests = requests?.filter(r => r.status === 'pending').length || 0;
    const readyPpts = presentations?.length || 0;

    return [
      {
        title: 'Presentations Ready',
        description: 'View and download all available presentations',
        count: readyPpts.toString(),
        icon: FileCheck,
        href: '/rep/doctors',
        color: 'text-primary',
      },
      {
        title: 'Available for Offline',
        description: 'Presentations not yet saved to this device',
        count: offlineCount?.toString() ?? '...',
        icon: CloudDownload,
        href: '/rep/offline',
        color: 'text-green-600',
      },
      {
        title: 'Pending Requests',
        description: 'Track updates you have submitted for review',
        count: pendingRequests.toString(),
        icon: Mail,
        href: '/rep/requests',
        color: 'text-yellow-500',
      },
      {
        title: 'Propose a Change',
        description: 'Add a new doctor or update slides',
        count: '+',
        icon: PlusCircle,
        href: '/rep/requests',
        color: 'text-accent',
      },
    ];
  }, [requests, presentations, offlineCount]);

  if (isLoading) {
    return (
      <div className="flex h-64 w-full items-center justify-center">
        <Loader className="h-8 w-8 animate-spin text-primary" />
         <p className="ml-4 text-muted-foreground">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Dashboard
        </h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4">
        {dashboardStats.map((item) => (
          <Card
            key={item.title}
            className="group flex flex-col transition-all hover:border-primary/50 hover:shadow-lg"
          >
            <Link href={item.href} className="flex h-full flex-col">
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle className="font-headline text-2xl">
                    {item.title}
                  </CardTitle>
                  <CardDescription>{item.description}</CardDescription>
                </div>
                <item.icon className={`h-8 w-8 ${item.color}`} />
              </CardHeader>
              <CardContent className="flex flex-grow items-end justify-between">
                <p className={`text-4xl font-bold ${item.count === '+' || item.count === '...' ? 'text-muted-foreground' : ''}`}>{item.count}</p>
                <div className="flex items-center text-sm text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary">
                  View <ArrowRight className="ml-1 h-4 w-4" />
                </div>
              </CardContent>
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
