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

// Mock data, to be replaced with Firestore data
const doctors = [
  {
    id: '1',
    name: 'Dr. Evelyn Reed',
    city: 'HOSUR',
    slides: [1, 5, 8],
  },
  {
    id: '2',
    name: 'Dr. Samuel Chen',
    city: 'DHARMAPURI',
    slides: [2, 3, 7, 9],
  },
  {
    id: '3',
    name: 'Dr. Isabella Vance',
    city: 'SALEM',
    slides: [1, 4, 6],
  },
];

const allSlides = Array.from({ length: 10 }, (_, i) => ({
  id: `slide-${i + 1}`,
  number: i + 1,
}));

function AddDoctorForm() {
  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="doctor-name">Doctor Name</Label>
        <Input id="doctor-name" placeholder="e.g., Dr. John Doe" />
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
         <Button className="w-full">Add Doctor</Button>
       </div>
    </div>
  );
}

function EditSlidesForm({ doctor }: { doctor: (typeof doctors)[0] }) {
  const [selectedSlides, setSelectedSlides] = React.useState(doctor.slides);

  const toggleSlide = (slideNumber: number) => {
    setSelectedSlides((prev) =>
      prev.includes(slideNumber)
        ? prev.filter((s) => s !== slideNumber)
        : [...prev, slideNumber]
    );
  };

  return (
    <div className="space-y-4">
        <div>
            <h4 className="font-medium">Editing Slides for {doctor.name}</h4>
            <p className="text-sm text-muted-foreground">Select the slides to include in the presentation.</p>
        </div>
      <div className="grid grid-cols-4 gap-2">
        {allSlides.map((slide) => (
          <Button
            key={slide.id}
            variant={selectedSlides.includes(slide.number) ? 'default' : 'outline'}
            onClick={() => toggleSlide(slide.number)}
          >
            Slide {slide.number}
          </Button>
        ))}
      </div>
      <div className="pt-4">
        <Button className="w-full">Save Changes</Button>
      </div>
    </div>
  );
}

export default function DoctorsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Manage Doctors
        </h1>
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Doctor
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Doctor</DialogTitle>
            </DialogHeader>
            <AddDoctorForm />
          </DialogContent>
        </Dialog>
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
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {doctors.map((doctor) => (
                <TableRow key={doctor.id}>
                  <TableCell className="font-medium">{doctor.name}</TableCell>
                  <TableCell>{doctor.city}</TableCell>
                  <TableCell>{doctor.slides.join(', ')}</TableCell>
                  <TableCell className="text-right">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <Edit className="h-4 w-4" />
                          <span className="sr-only">Edit Slides</span>
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                         <DialogHeader>
                            <DialogTitle>Edit Slides</DialogTitle>
                         </DialogHeader>
                         <EditSlidesForm doctor={doctor} />
                      </DialogContent>
                    </Dialog>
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
