
'use client';

import React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ArrowRight,
  Loader,
  FileCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useUser } from '@/firebase';

export default function RepDashboardPage() {
  const { isUserLoading } = useUser();

  if (isUserLoading) {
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

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="group flex flex-col transition-all hover:border-primary/50 hover:shadow-lg">
            <Link href="/rep/doctors" className="flex h-full flex-col">
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle className="font-headline text-2xl">
                    Presentations
                  </CardTitle>
                  <CardDescription>View and download presentations</CardDescription>
                </div>
                <FileCheck className={`h-8 w-8 text-primary`} />
              </CardHeader>
              <CardContent className="flex flex-grow items-end justify-between">
                <div className="flex items-center text-sm text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary">
                  View <ArrowRight className="ml-1 h-4 w-4" />
                </div>
              </CardContent>
            </Link>
          </Card>
      </div>
    </div>
  );
}
