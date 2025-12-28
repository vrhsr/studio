'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { CITIES } from '@/lib/cities';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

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

function AddRepForm({ city }: { city: string }) {
  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="rep-name">Representative Name</Label>
        <Input id="rep-name" placeholder="e.g., John Doe" />
      </div>
      <div>
        <Label htmlFor="rep-phone">Phone Number</Label>
        <Input id="rep-phone" placeholder="+91 12345 67890" />
      </div>
      <div>
        <Label htmlFor="city">City</Label>
        <Select defaultValue={city} disabled>
          <SelectTrigger id="city">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CITIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="pt-4">
        <Button className="w-full">Add Representative</Button>
      </div>
    </div>
  );
}

export default function RepsForCityPage() {
  const params = useParams();
  const city = decodeURIComponent(params.city as string);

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
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Rep
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Representative to {city}</DialogTitle>
            </DialogHeader>
            <AddRepForm city={city} />
          </DialogContent>
        </Dialog>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">
            {reps.length} Representative{reps.length === 1 ? '' : 's'} in {city}
          </CardTitle>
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
