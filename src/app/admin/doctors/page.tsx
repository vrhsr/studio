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
import { PlusCircle, Edit, MoreHorizontal, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { CITIES } from '@/lib/cities';
import React from 'react';
import { Badge } from '@/components/ui/badge';

// Mock data, to be replaced with Firestore data
const doctors = [
  {
    id: '1',
    name: 'Dr. Evelyn Reed',
    city: 'HOSUR',
    slides: [1, 5, 8],
    status: 'ready'
  },
  {
    id: '2',
    name: 'Dr. Samuel Chen',
    city: 'DHARMAPURI',
    slides: [2, 3, 7, 9],
    status: 'pending'
  },
  {
    id: '3',
    name: 'Dr. Isabella Vance',
    city: 'SALEM',
    slides: [1, 4, 6],
    status: 'error'
  },
];

const allSlides = Array.from({ length: 36 }, (_, i) => ({
  id: `slide-${i + 1}`,
  number: i + 1,
}));

function DoctorForm({ doctor }: { doctor?: (typeof doctors)[0] }) {
  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="doctor-name">Doctor Name</Label>
        <Input id="doctor-name" placeholder="e.g., Dr. John Doe" defaultValue={doctor?.name} />
      </div>
      <div>
        <Label htmlFor="city">City</Label>
        <Select defaultValue={doctor?.city}>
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
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-72 overflow-y-auto p-1">
        {allSlides.map((slide) => (
          <Button
            key={slide.id}
            variant={selectedSlides.includes(slide.number) ? 'default' : 'outline'}
            onClick={() => toggleSlide(slide.number)}
            size="sm"
          >
            {slide.number}
          </Button>
        ))}
      </div>
      <div className="pt-4">
        <Button className="w-full">Save Changes & Regenerate PPT</Button>
      </div>
    </div>
  );
}

export default function DoctorsPage() {
  const [open, setOpen] = React.useState<string | null>(null);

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
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Manage Doctors
        </h1>
        <Dialog onOpenChange={(isOpen) => !isOpen && setOpen(null)} >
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
            <DoctorForm />
            <DialogFooter>
                <Button className="w-full">Save and Assign Slides</Button>
            </DialogFooter>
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
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {doctors.map((doctor) => (
                <TableRow key={doctor.id}>
                  <TableCell className="font-medium">{doctor.name}</TableCell>
                  <TableCell>{doctor.city}</TableCell>
                  <TableCell>{doctor.slides.join(', ')}</TableCell>
                  <TableCell>{getStatusBadge(doctor.status)}</TableCell>
                  <TableCell className="text-right">
                    <Dialog open={open === doctor.id} onOpenChange={(isOpen) => !isOpen && setOpen(null)}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => setOpen(doctor.id)}>
                                <Edit className="mr-2 h-4 w-4" /> Edit Slides
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-red-500 focus:bg-red-500/10 focus:text-red-600">
                                <Trash2 className="mr-2 h-4 w-4" /> Delete Doctor
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      <DialogContent className="max-w-2xl">
                         <DialogHeader>
                            <DialogTitle>Edit Slides</DialogTitle>
                             <DialogDescription>
                                Changes will trigger a new PPT generation for {doctor.name}.
                            </DialogDescription>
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
