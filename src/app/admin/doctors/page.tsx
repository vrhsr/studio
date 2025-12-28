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
  DialogTrigger,
  DialogFooter,
  DialogDescription,
  DialogClose,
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
import { cn } from '@/lib/utils';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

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

type Doctor = (typeof initialDoctors)[0];

const allSlides = Array.from({ length: 36 }, (_, i) => ({
  id: `slide-${i + 1}`,
  number: i + 1,
  url: `https://placehold.co/1920x1080/000000/FFF?text=Slide+${i + 1}`,
}));

function DoctorForm({
  doctor,
  onSave,
  defaultCity,
}: {
  doctor?: Partial<Doctor>;
  onSave: (details: { name: string; city: string }) => void;
  defaultCity?: string;
}) {
  const [name, setName] = React.useState(doctor?.name || '');
  const [city, setCity] = React.useState(doctor?.city || defaultCity || '');

  const handleSave = () => {
    if (name && city) {
      onSave({ name, city });
    }
  };

  return (
    <>
      <div className="space-y-4">
        <div>
          <Label htmlFor="doctor-name">Doctor Name</Label>
          <Input
            id="doctor-name"
            placeholder="e.g., Dr. John Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="city">City</Label>
          <Select value={city} onValueChange={setCity} disabled={!!defaultCity}>
            <SelectTrigger id="city">
              <SelectValue placeholder="Select a city" />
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
      </div>
      <DialogFooter>
        <Button onClick={handleSave} disabled={!name || !city}>
          Save and Assign Slides
        </Button>
      </DialogFooter>
    </>
  );
}

function EditSlidesForm({
  doctor,
  onSave,
}: {
  doctor: Partial<Doctor>;
  onSave: (slides: number[]) => void;
}) {
  const [selectedSlides, setSelectedSlides] = React.useState(
    doctor.slides || []
  );

  const toggleSlide = (slideNumber: number) => {
    setSelectedSlides((prev) =>
      prev.includes(slideNumber)
        ? prev.filter((s) => s !== slideNumber)
        : [...prev, slideNumber]
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Assign Slides for {doctor.name}</DialogTitle>
        <DialogDescription>
          Select the slides to include in the presentation. This will create the
          initial presentation.
        </DialogDescription>
      </DialogHeader>
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-72 overflow-y-auto p-1 border rounded-md">
        {allSlides.map((slide) => (
          <div key={slide.id} className="relative aspect-video">
            <img
              src={slide.url}
              alt={`Slide ${slide.number}`}
              className={cn(
                'w-full h-full object-cover rounded-md cursor-pointer transition-all',
                selectedSlides.includes(slide.number)
                  ? 'ring-2 ring-primary ring-offset-2 ring-offset-background'
                  : 'opacity-60 hover:opacity-100'
              )}
              onClick={() => toggleSlide(slide.number)}
            />
            <div className="absolute top-1 right-1 bg-background/70 text-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
              {slide.number}
            </div>
          </div>
        ))}
      </div>
      <DialogFooter>
        <DialogClose asChild>
           <Button variant="outline">Cancel</Button>
        </DialogClose>
        <Button onClick={() => onSave(selectedSlides)} disabled={selectedSlides.length === 0}>
           Save and Create Presentation
        </Button>
      </DialogFooter>
    </>
  );
}

export default function DoctorsPage() {
  const searchParams = useSearchParams();
  const cityFilter = searchParams.get('city');

  const [doctors, setDoctors] = React.useState(initialDoctors);
  const [editDoctor, setEditDoctor] = React.useState<Doctor | null>(null);
  const [isAddDoctorOpen, setIsAddDoctorOpen] = React.useState(false);
  const [addDoctorStep, setAddDoctorStep] = React.useState<'form' | 'slides'>(
    'form'
  );
  const [newDoctorDetails, setNewDoctorDetails] = React.useState<Partial<
    Doctor
  > | null>(null);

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

  const handleOpenAddDoctor = () => {
    setNewDoctorDetails(null);
    setAddDoctorStep('form');
    setIsAddDoctorOpen(true);
  };
  
  const handleDoctorFormSave = (details: { name: string; city: string }) => {
    setNewDoctorDetails(details);
    setAddDoctorStep('slides');
  };

  const handleNewDoctorSlidesSave = (slides: number[]) => {
    if (newDoctorDetails) {
        const newDoctor: Doctor = {
            id: (doctors.length + 1).toString(),
            name: newDoctorDetails.name!,
            city: newDoctorDetails.city!,
            slides,
            status: 'ready'
        };
        setDoctors(prev => [...prev, newDoctor]);
    }
    // Here you would add the new doctor to your Firestore collection
    setIsAddDoctorOpen(false);
    // Reset state
    setNewDoctorDetails(null);
    setAddDoctorStep('form');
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
        <Button onClick={handleOpenAddDoctor}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Doctor
        </Button>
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
      
      {/* Add Doctor Dialog */}
      <Dialog open={isAddDoctorOpen} onOpenChange={setIsAddDoctorOpen}>
        <DialogContent className="max-w-2xl">
           {addDoctorStep === 'form' ? (
            <>
              <DialogHeader>
                <DialogTitle>Add New Doctor</DialogTitle>
                 <DialogDescription>
                  Enter the doctor's details below to get started. {cityFilter && `They will be added to ${cityFilter}.`}
                </DialogDescription>
              </DialogHeader>
              <DoctorForm onSave={handleDoctorFormSave} defaultCity={cityFilter || undefined} />
            </>
          ) : (
             <EditSlidesForm doctor={newDoctorDetails!} onSave={handleNewDoctorSlidesSave} />
          )}
        </DialogContent>
      </Dialog>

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
