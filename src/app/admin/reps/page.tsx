'use client';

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
import { PlusCircle, Edit } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { CITIES } from '@/lib/cities';
import React from 'react';
import { Badge } from '@/components/ui/badge';

// Mock data, to be replaced with Firestore data
const reps = [
  {
    id: '1',
    name: 'Rahul Kumar',
    city: 'HOSUR',
    status: 'active',
  },
  {
    id: '2',
    name: 'Priya Sharma',
    city: 'DHARMAPURI',
    status: 'active',
  },
  {
    id: '3',
    name: 'Anjali Singh',
    city: 'SALEM',
    status: 'inactive',
  },
];


function AddRepForm() {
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
        <Select>
          <SelectTrigger id="city">
            <SelectValue placeholder="Select a city" />
          </SelectTrigger>
          <SelectContent>
            {CITIES.map((city) => (
              <SelectItem key={city} value={city}>
                {city}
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


export default function RepsPage() {
  return (
    <div className="space-y-6">
       <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Manage Representatives
        </h1>
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Rep
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Representative</DialogTitle>
            </DialogHeader>
            <AddRepForm />
          </DialogContent>
        </Dialog>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Representatives List</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rep Name</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reps.map((rep) => (
                <TableRow key={rep.id}>
                  <TableCell className="font-medium">{rep.name}</TableCell>
                  <TableCell>{rep.city}</TableCell>
                   <TableCell>
                    <Badge variant={rep.status === 'active' ? 'default' : 'destructive'}>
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
