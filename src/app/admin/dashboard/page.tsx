'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Users,
  HeartPulse,
  Mail,
  Building,
  FileText,
  AlertCircle,
  PlusCircle,
  UploadCloud,
  Loader,
} from 'lucide-react';
import Link from 'next/link';
import { AddRepDialog } from '@/app/admin/reps/AddRepDialog';
import React from 'react';
import { AddDoctorDialog } from '../doctors/AddDoctorDialog';
import { useCollection } from '@/firebase/firestore/use-collection';
import { collection } from 'firebase/firestore';
import { useFirestore, useMemoFirebase } from '@/firebase';

// Mock Data based on the provided requirements
const stats = [
  {
    title: 'Total Reps',
    value: '48',
    icon: Users,
  },
  {
    title: 'Total Doctors',
    value: '752',
    icon: HeartPulse,
  },
  {
    title: 'PPTs Generated Today',
    value: '128',
    icon: FileText,
  },
  {
    title: 'Pending Requests',
    value: '12',
    icon: Mail,
    variant: 'destructive',
  },
  {
    title: 'Active Cities',
    value: '4',
    icon: Building,
  },
  {
    title: 'Errors in 24h',
    value: '1',
    icon: AlertCircle,
    variant: 'destructive',
  },
];

const recentActivity = [
  {
    by: 'Admin',
    action: 'Generated PPT for Dr. Senthil - Salem',
    time: '2m ago',
  },
  {
    by: 'Rep: Ravi',
    action: 'Requested slide change for Dr. Kumar',
    time: '15m ago',
  },
  {
    by: 'System',
    action: 'Auto-regenerated PPT for a Dharmapuri doctor',
    time: '45m ago',
  },
  {
    by: 'Admin',
    action: 'Added new slide template #27',
    time: '1h ago',
  },
];

const doctorStatusByCity = [
  {
    city: 'Hosur',
    updated: 12,
    pending: 2,
    error: 0,
  },
  {
    city: 'Dharmapuri',
    updated: 7,
    pending: 0,
    error: 1,
  },
  {
    city: 'Salem',
    updated: 15,
    pending: 0,
    error: 0,
  },
  {
    city: 'Kallakurichi',
    updated: 6,
    pending: 3,
    error: 0,
  },
];

type City = { id: string, name: string };

export default function AdminDashboardPage() {
  const firestore = useFirestore();
  const citiesCollection = useMemoFirebase(
    () => (firestore ? collection(firestore, 'cities') : null),
    [firestore]
  );
  const { data: cities, isLoading: isLoadingCities } = useCollection<City>(citiesCollection);

  const handleRepAdded = () => {
    // Here you would typically re-fetch data or update state
    console.log("A new representative has been added from the dashboard.");
  };

  const handleDoctorAdded = () => {
    // Here you would typically re-fetch data or update state
    console.log("A new doctor has been added from the dashboard.");
  }

  const getStatusBadge = (status: { updated: number, pending: number, error: number }) => {
    if (status.error > 0) return <Badge variant="destructive">Error</Badge>;
    if (status.pending > 0) return <Badge variant="secondary">Pending</Badge>;
    return <Badge>Ready</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Dashboard
        </h1>
        <div className="flex flex-col gap-2 md:flex-row">
            <AddDoctorDialog onDoctorAdded={handleDoctorAdded} triggerButton={
              <Button variant="outline"><PlusCircle className="mr-2 h-4 w-4" /> Add Doctor</Button>
            } />
            <AddRepDialog 
              cities={cities || []}
              isLoadingCities={isLoadingCities}
              onRepAdded={handleRepAdded} 
              triggerButton={
                <Button><Users className="mr-2 h-4 w-4" /> Add Rep</Button>
              } />
            <Button asChild>
              <Link href="/admin/slides">
                <UploadCloud className="mr-2 h-4 w-4" /> Upload Slide
              </Link>
            </Button>
        </div>
      </div>
      
      {/* System Status Summary */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Activity Log */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
                <TableBody>
                    {recentActivity.map((activity, index) => (
                        <TableRow key={index}>
                            <TableCell>
                                <div className="font-medium">{activity.action}</div>
                                <div className="text-sm text-muted-foreground">{activity.by}</div>
                            </TableCell>
                            <TableCell className="text-right text-muted-foreground">{activity.time}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
          </CardContent>
        </Card>
        
        {/* Doctor Overview Widget */}
        <Card>
          <CardHeader>
            <CardTitle>Presentation Status by City</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>City</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead>Pending</TableHead>
                  <TableHead>Errors</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {doctorStatusByCity.map((city) => (
                  <TableRow key={city.city}>
                    <TableCell className="font-medium">{city.city}</TableCell>
                    <TableCell>{city.updated}</TableCell>
                    <TableCell>{city.pending}</TableCell>
                    <TableCell
                      className={city.error > 0 ? 'text-destructive' : ''}
                    >
                      {city.error}
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(city)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
