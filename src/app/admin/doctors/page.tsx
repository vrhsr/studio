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
import { PlusCircle, Edit, MoreHorizontal, Trash2, ArrowLeft } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogClose,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AddDoctorDialog, EditSlidesForm } from './AddDoctorDialog';

// Mock data, to be replaced with Firestore data
const initialDoctors = [
  {
    id: '1',
    name: 'Dr. Evelyn Reed',
    city: 'HOSUR',
    slides: [1, 5, 8],
    status: 'ready',
  },
  {
    id: '2',
    name: 'Dr. Samuel Chen',
    city: 'DHARMAPURI',
    slides: [2, 3, 7, 9],
    status: 'pending',
  },
  {
    id: '3',
    name: 'Dr. Isabella Vance',
    city: 'SALEM',
    slides: [1, 4, 6],
    status: 'error',
  },
  {
    id: '4',
    name: 'Dr. Marcus Bell',
    city: 'HOSUR',
    slides: [1, 2, 10],
    status: 'ready',
  },
  {
    id: '5',
    name: 'Dr. Priya Patel',
    city: 'KALLAKURICHI',
    slides: [4, 5, 11],
    status: 'pending',
  },
];

export type Doctor = (typeof initialDoctors)[0];


export default function DoctorsPage() {
  const searchParams = useSearchParams();
  const cityFilter = searchParams.get('city');

  const [doctors, setDoctors] = React.useState(initialDoctors);
  const [editDoctor, setEditDoctor] = React.useState<Doctor | null>(null);

  const filteredDoctors = React.useMemo(() => {
    if (!cityFilter) return doctors;
    return doctors.filter((doc) => doc.city === cityFilter);
  }, [doctors, cityFilter]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ready':
        return <Badge variant="default">Ready</Badge>;
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      case 'error':
        return <Badge variant="destructive">Error</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const handleDoctorAdded = (newDoctor: Omit<Doctor, 'id' | 'status'>) => {
    const newDoctorWithId: Doctor = {
      id: (doctors.length + 1).toString(),
      ...newDoctor,
      status: 'ready'
    };
    setDoctors(prev => [...prev, newDoctorWithId]);
    // Here you would add the new doctor to your Firestore collection
  };
  
  const handleEditSlidesSave = (slides: number[]) => {
    if (editDoctor) {
        setDoctors(prev => prev.map(doc => 
            doc.id === editDoctor.id ? { ...doc, slides, status: 'ready' } : doc
        ));
    }
    // Here you would update the doctor in your Firestore collection
    setEditDoctor(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {cityFilter && (
            <Button variant="outline" size="icon" asChild>
                <Link href="/admin/cities">
                    <ArrowLeft className="h-4 w-4" />
                </Link>
            </Button>
          )}
          <h1 className="font-headline text-3xl font-bold tracking-tight">
            Manage Doctors {cityFilter && <span className="text-primary">({cityFilter})</span>}
          </h1>
        </div>
        <AddDoctorDialog
          onDoctorAdded={handleDoctorAdded}
          defaultCity={cityFilter || undefined}
          triggerButton={
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Doctor
            </Button>
          }
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Doctors List</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doctor Name</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Assigned Slides</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDoctors.map((doctor) => (
                <TableRow key={doctor.id}>
                  <TableCell className="font-medium">{doctor.name}</TableCell>
                  <TableCell>{doctor.city}</TableCell>
                  <TableCell>{doctor.slides.join(', ')}</TableCell>
                  <TableCell>{getStatusBadge(doctor.status)}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => setEditDoctor(doctor)}>
                          <Edit className="mr-2 h-4 w-4" /> Edit Slides
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-red-500 focus:bg-red-500/10 focus:text-red-600">
                          <Trash2 className="mr-2 h-4 w-4" /> Delete Doctor
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      {/* Edit Slides Dialog */}
      <Dialog open={!!editDoctor} onOpenChange={(open) => !open && setEditDoctor(null)}>
        <DialogContent className="max-w-2xl">
          {editDoctor && (
             <EditSlidesForm doctor={editDoctor} onSave={handleEditSlidesSave} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
