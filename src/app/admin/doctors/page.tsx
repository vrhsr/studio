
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
import { PlusCircle, Edit, MoreHorizontal, Trash2, ArrowLeft, Loader } from 'lucide-react';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import React, { useTransition } from 'react';
import { Badge } from '@/components/ui/badge';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AddDoctorDialog, EditSlidesForm } from './AddDoctorDialog';
import { useCollection, WithId } from '@/firebase/firestore/use-collection';
import { collection, query, where, addDoc, doc, updateDoc, deleteDoc, getDocs, serverTimestamp, writeBatch, Timestamp } from 'firebase/firestore';
import { useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { autoGeneratePPT } from '@/ai/flows/ppt-auto-generation';
import { allSlides } from '@/lib/slides';

export type Doctor = { 
  name: string;
  city: string;
  selectedSlides: number[];
};

type Presentation = { 
  doctorId: string;
  city: string;
  pptUrl?: string;
  updatedAt: Timestamp;
  updatedBy: string;
  dirty: boolean;
  error?: string;
};

type EnrichedDoctor = WithId<Doctor> & {
    presentationStatus?: 'ready' | 'pending' | 'error' | 'generating';
};

export default function DoctorsPage() {
  const searchParams = useSearchParams();
  const cityFilter = searchParams.get('city');
  const firestore = useFirestore();
  const { user: adminUser } = useUser();
  const { toast } = useToast();

  const [editDoctor, setEditDoctor] = React.useState<WithId<Doctor> | null>(null);
  const [doctorToDelete, setDoctorToDelete] = React.useState<WithId<Doctor> | null>(null);
  const [isGenerating, startTransition] = useTransition();
  const [generatingId, setGeneratingId] = React.useState<string | null>(null);

  const doctorsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    const doctorsCollection = collection(firestore, 'doctors');
    if (cityFilter) {
      return query(doctorsCollection, where('city', '==', cityFilter));
    }
    return doctorsCollection;
  }, [firestore, cityFilter]);

  const presentationsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'presentations');
  }, [firestore]);

  const { data: doctors, isLoading: isLoadingDoctors, error: doctorsError } = useCollection<Doctor>(doctorsQuery);
  const { data: presentations, isLoading: isLoadingPresentations } = useCollection<Presentation>(presentationsQuery);
  const isLoading = isLoadingDoctors || isLoadingPresentations;

  const enrichedDoctors = React.useMemo((): EnrichedDoctor[] => {
    if (!doctors) return [];
    const presentationMap = new Map(presentations?.map(p => [p.doctorId, p]));

    return doctors.map(doctor => {
        const presentation = presentationMap.get(doctor.id);
        let status: EnrichedDoctor['presentationStatus'];

        if (generatingId === doctor.id) {
            status = 'generating';
        } else if (presentation?.error) {
            status = 'error';
        } else if (presentation?.dirty) {
            status = 'pending';
        } else if (presentation?.pptUrl) {
            status = 'ready';
        }

        return { ...doctor, presentationStatus: status };
    });
}, [doctors, presentations, generatingId]);


  const getStatusBadge = (status?: EnrichedDoctor['presentationStatus']) => {
    switch (status) {
      case 'ready':
        return <Badge variant="default">Ready</Badge>;
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      case 'error':
        return <Badge variant="destructive">Error</Badge>;
      case 'generating':
        return <Badge variant="default" className="bg-blue-600">Generating...</Badge>;
      default:
        return <Badge variant="outline">Not Generated</Badge>;
    }
  };

  /**
   * Generates a PPT and then creates or updates the corresponding presentation document.
   */
  const generateAndUpsertPresentation = async (doctorId: string, city: string, selectedSlides: number[]) => {
      if (!firestore || !adminUser) {
        toast({ variant: 'destructive', title: 'Error', description: 'User or database not available.' });
        return;
      }
       if (selectedSlides.length === 0) {
        toast({ variant: 'destructive', title: 'No Slides Selected', description: 'Cannot generate a presentation with no slides.' });
        return;
      }

      setGeneratingId(doctorId);

      try {
        const slideUrls = selectedSlides
            .map(slideNum => allSlides.find(s => s.number === slideNum)?.url)
            .filter((url): url is string => !!url);
        
        if (slideUrls.length !== selectedSlides.length) {
          throw new Error('Some selected slide numbers do not have a corresponding slide URL.');
        }

        const result = await autoGeneratePPT({ doctorId, slideUrls });

        const presentationsRef = collection(firestore, 'presentations');
        const q = query(presentationsRef, where('doctorId', '==', doctorId));
        const snapshot = await getDocs(q);

        const presentationData = {
            doctorId,
            city,
            pptUrl: result.pptUrl,
            updatedAt: serverTimestamp(),
            updatedBy: adminUser.uid,
            dirty: false, // Presentation is fresh
            error: null,
        };

        if (snapshot.empty) {
            await addDoc(presentationsRef, presentationData);
        } else {
            const existingDocRef = snapshot.docs[0].ref;
            await updateDoc(existingDocRef, presentationData);
        }
        toast({ title: 'Presentation Generated', description: `Presentation for the doctor is ready for download.` });

      } catch (err: any) {
        console.error("Error during presentation generation/upsert:", err);
        toast({ variant: 'destructive', title: 'Generation Failed', description: err.message || 'An unknown error occurred.' });
        // Optionally update the presentation doc with an error state
        const presentationsRef = collection(firestore, 'presentations');
        const q = query(presentationsRef, where('doctorId', '==', doctorId));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
            await updateDoc(snapshot.docs[0].ref, { error: err.message, dirty: false });
        }
      } finally {
        setGeneratingId(null);
      }
  }


  const handleDoctorAdded = async (newDoctor: Omit<Doctor, 'status'>) => {
    if (!firestore) return;
    const doctorsCollection = collection(firestore, 'doctors');

    startTransition(async () => {
        try {
            const docRef = await addDoc(doctorsCollection, newDoctor).catch(err => {
                const contextualError = new FirestorePermissionError({
                    operation: 'create',
                    path: doctorsCollection.path,
                    requestResourceData: newDoctor
                });
                errorEmitter.emit('permission-error', contextualError);
                throw err; 
            });
            toast({
                title: "Doctor Added",
                description: `${newDoctor.name} has been successfully added. Generating presentation...`,
            });
            // Now generate the presentation immediately
            await generateAndUpsertPresentation(docRef.id, newDoctor.city, newDoctor.selectedSlides);

        } catch(err) {
            console.error("Error adding doctor:", err);
            toast({
                variant: "destructive",
                title: "Failed to Add Doctor",
                description: "Could not save the new doctor. Please check the console for details."
            });
        }
    });
  };
  
  const handleEditSlidesSave = async (slides: number[]) => {
    if (!editDoctor || !firestore) return;
    const doctorRef = doc(firestore, 'doctors', editDoctor.id);
    const updatedData = { selectedSlides: slides };
    
    startTransition(async () => {
        try {
            await updateDoc(doctorRef, updatedData).catch(err => {
                const contextualError = new FirestorePermissionError({
                    operation: 'update',
                    path: doctorRef.path,
                    requestResourceData: updatedData
                });
                errorEmitter.emit('permission-error', contextualError);
                throw err;
            });
            toast({
                title: "Slides Updated",
                description: `Slides for ${editDoctor.name} have been updated. Regenerating presentation...`,
            });
            // Now regenerate the presentation immediately
            await generateAndUpsertPresentation(editDoctor.id, editDoctor.city, slides);
        } catch (err) {
            console.error("Error updating slides:", err);
            toast({
                variant: "destructive",
                title: "Failed to Update Slides",
                description: "Could not save slide changes. Please check the console for details."
            });
        } finally {
            setEditDoctor(null);
        }
    });
  }

  const handleDeleteDoctor = async () => {
    if (!doctorToDelete || !firestore) return;
    
    const batch = writeBatch(firestore);

    const doctorRef = doc(firestore, 'doctors', doctorToDelete.id);
    
    const presentationsRef = collection(firestore, 'presentations');
    const q = query(presentationsRef, where('doctorId', '==', doctorToDelete.id));

    try {
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        const presentationDocRef = snapshot.docs[0].ref;
        batch.delete(presentationDocRef); 
      }

      batch.delete(doctorRef); 

      await batch.commit().catch(err => {
        const contextualError = new FirestorePermissionError({
            operation: 'delete',
            path: doctorRef.path,
        });
        errorEmitter.emit('permission-error', contextualError);
        throw err;
      });

      toast({
        title: 'Doctor Deleted',
        description: `${doctorToDelete.name} and their associated presentation have been successfully deleted.`,
      });

    } catch(err) {
      console.error("Error deleting doctor and presentation:", err);
      toast({
        variant: "destructive",
        title: "Failed to Delete Doctor",
        description: "Could not delete the doctor. Please check the console."
      });
    } finally {
      setDoctorToDelete(null);
    }
  };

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
            <Button disabled={isGenerating}>
              {isGenerating ? <Loader className="mr-2 h-4 w-4 animate-spin" /> : <PlusCircle className="mr-2 h-4 w-4" />}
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
            {isLoading ? (
                <div className="flex h-64 items-center justify-center">
                    <Loader className="h-8 w-8 animate-spin text-primary" />
                    <p className="ml-4 text-muted-foreground">Loading doctors...</p>
                </div>
            ) : doctorsError ? (
                <div className="py-8 text-center text-destructive">
                    Failed to load doctors. This may be a security rule issue. Check the console.
                </div>
            ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doctor Name</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Assigned Slides</TableHead>
                <TableHead>Presentation Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {enrichedDoctors && enrichedDoctors.length > 0 ? enrichedDoctors.map((doctor) => (
                <TableRow key={doctor.id} className={generatingId === doctor.id ? 'opacity-50' : ''}>
                  <TableCell className="font-medium">{doctor.name}</TableCell>
                  <TableCell>{doctor.city}</TableCell>
                  <TableCell>{doctor.selectedSlides.join(', ')}</TableCell>
                  <TableCell>{getStatusBadge(doctor.presentationStatus)}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0" disabled={isGenerating}>
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => setEditDoctor(doctor)} disabled={generatingId === doctor.id}>
                          <Edit className="mr-2 h-4 w-4" /> Edit Slides
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                            className="text-red-500 focus:bg-red-500/10 focus:text-red-600"
                            onClick={() => setDoctorToDelete(doctor)}
                            disabled={generatingId === doctor.id}
                        >
                          <Trash2 className="mr-2 h-4 w-4" /> Delete Doctor
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              )) : (
                <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                        No doctors found.
                    </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          )}
        </CardContent>
      </Card>
      
      {/* Edit Slides Dialog */}
      <Dialog open={!!editDoctor} onOpenChange={(open) => !open && setEditDoctor(null)}>
        <DialogContent className="max-w-2xl">
          {editDoctor && (
             <EditSlidesForm doctor={editDoctor} onSave={handleEditSlidesSave} isSaving={isGenerating} />
          )}
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!doctorToDelete} onOpenChange={(open) => !open && setDoctorToDelete(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                    This action will permanently delete the record for <span className="font-bold">{doctorToDelete?.name}</span> and their associated presentation. This cannot be undone.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteDoctor} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
