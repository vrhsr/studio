'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { PlusCircle, Edit, ArrowLeft } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { City } from '@/lib/cities';
import { AddRepDialog } from '../AddRepDialog';


// Mock data, to be replaced with Firestore data
const allReps = [
  { id: '1', name: 'Rahul Kumar', city: 'HOSUR', status: 'active', phone: '+919876543210' },
  { id: '2', name: 'Priya Sharma', city: 'DHARMAPURI', status: 'active', phone: '+919876543211' },
  { id: '3', name: 'Anjali Singh', city: 'SALEM', status: 'inactive', phone: '+919876543212' },
  { id: '4', name: 'Suresh Verma', city: 'HOSUR', status: 'active', phone: '+919876543213' },
  { id: '5', name: 'Deepa Iyer', city: 'KALLAKURICHI', status: 'active', phone: '+919876543214' },
  { id: '6', name: 'Manoj Reddy', city: 'SALEM', status: 'active', phone: '+919876543215' },
];

type Rep = (typeof allReps)[0];

export default function RepsForCityPage() {
  const params = useParams();
  const city = decodeURIComponent(params.city as string) as City;

  const reps = React.useMemo(
    () =>
      allReps
        .filter((rep) => rep.city === city)
        .sort((a, b) => {
          if (a.status === 'active' && b.status !== 'active') return -1;
          if (a.status !== 'active' && b.status === 'active') return 1;
          return a.name.localeCompare(b.name);
        }),
    [city]
  );
  
  const handleRepAdded = () => {
    // In a real implementation with Firestore, you would re-fetch the data here.
    // For now, we can just log it.
    console.log("A new representative has been added. Refreshing data...");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/admin/reps">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="font-headline text-3xl font-bold tracking-tight">
            Reps for <span className="text-primary">{city}</span>
          </h1>
        </div>
        <AddRepDialog 
          defaultCity={city} 
          onRepAdded={handleRepAdded} 
          triggerButton={
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Rep
            </Button>
          }
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">
            {reps.length} Representative{reps.length === 1 ? '' : 's'} in {city}
          </CardTitle>
          <CardDescription>
            This is a list of representatives assigned to this city. Use the button above to add a new one.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rep Name</TableHead>
                <TableHead>Phone Number</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reps.map((rep) => (
                <TableRow key={rep.id}>
                  <TableCell className="font-medium">{rep.name}</TableCell>
                  <TableCell>{rep.phone}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        rep.status === 'active' ? 'default' : 'destructive'
                      }
                    >
                      {rep.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon">
                      <Edit className="h-4 w-4" />
                      <span className="sr-only">Edit Rep</span>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
