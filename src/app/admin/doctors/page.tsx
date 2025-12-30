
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
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AddDoctorDialog, EditSlidesForm } from './AddDoctorDialog';
import { useCollection, WithId } from '@/firebase/firestore/use-collection';
import { collection, query, where, addDoc, doc, updateDoc, deleteDoc, getDocs, serverTimestamp, writeBatch } from 'firebase/firestore';
import { useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export type Doctor = { 
  name: string;
  city: string;
  selectedSlides: number[];
  status?: 'ready' | 'pending' | 'error'; // status is more of a UI concern based on presentation
};


export default function DoctorsPage() {
  const searchParams = useSearchParams();
  const cityFilter = searchParams.get('city');
  const firestore = useFirestore();
  const { user: adminUser } = useUser();
  const { toast } = useToast();

  const [editDoctor, setEditDoctor] = React.useState<WithId<Doctor> | null>(null);
  const [doctorToDelete, setDoctorToDelete] = React.useState<WithId<Doctor> | null>(null);

  const doctorsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    const doctorsCollection = collection(firestore, 'doctors');
    if (cityFilter) {
      return query(doctorsCollection, where('city', '==', cityFilter));
    }
    return doctorsCollection;
  }, [firestore, cityFilter]);

  const { data: doctors, isLoading, error } = useCollection<Doctor>(doctorsQuery);

  const getStatusBadge = (status?: string) => {
    // This is a placeholder as 'status' is not in the Doctor schema.
    // It can be derived from the associated presentation's 'dirty' flag.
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

  /**
   * Creates or updates a presentation document when a doctor's slides change.
   * This flags the presentation as 'dirty' to trigger regeneration.
   */
  const upsertPresentation = async (doctorId: string, city: string) => {
      if (!firestore || !adminUser) return;
      const presentationsRef = collection(firestore, 'presentations');
      const q = query(presentationsRef, where('doctorId', '==', doctorId));
      
      try {
          const snapshot = await getDocs(q);
          const presentationData = {
              doctorId,
              city,
              updatedAt: serverTimestamp(),
              updatedBy: adminUser.uid,
              dirty: true
          };

          if (snapshot.empty) {
              // Create a new presentation document
              await addDoc(presentationsRef, presentationData).catch(err => {
                 const contextualError = new FirestorePermissionError({ operation: 'create', path: presentationsRef.path, requestResourceData: presentationData });
                 errorEmitter.emit('permission-error', contextualError);
                 throw err;
              });
              toast({ title: 'Presentation Created', description: 'A new presentation record has been created and marked for generation.' });
          } else {
              // Update the existing presentation document
              const existingDocRef = snapshot.docs[0].ref;
              await updateDoc(existingDocRef, presentationData).catch(err => {
                const contextualError = new FirestorePermissionError({ operation: 'update', path: existingDocRef.path, requestResourceData: presentationData });
                errorEmitter.emit('permission-error', contextualError);
                throw err;
              });
              toast({ title: 'Presentation Updated', description: 'Presentation has been marked for regeneration.' });
          }
      } catch(err) {
        console.error("Error upserting presentation:", err);
        toast({ variant: 'destructive', title: 'Presentation Error', description: 'Could not create or update the presentation record.' });
      }
  }


  const handleDoctorAdded = async (newDoctor: Omit<Doctor, 'status'>) => {
    if (!firestore) return;
    const doctorsCollection = collection(firestore, 'doctors');
    try {
        const docRef = await addDoc(doctorsCollection, newDoctor).catch(err => {
            const contextualError = new FirestorePermissionError({
                operation: 'create',
                path: doctorsCollection.path,
                requestResourceData: newDoctor
            });
            errorEmitter.emit('permission-error', contextualError);
            throw err; // re-throw to be caught by outer catch
        });
        toast({
            title: "Doctor Added",
            description: `${newDoctor.name} has been successfully added.`,
        });
        // Now create the corresponding presentation record
        await upsertPresentation(docRef.id, newDoctor.city);
    } catch(err) {
        console.error("Error adding doctor:", err);
        toast({
            variant: "destructive",
            title: "Failed to Add Doctor",
            description: "Could not save the new doctor. Please check the console for details."
        });
    }
  };
  
  const handleEditSlidesSave = async (slides: number[]) => {
    if (!editDoctor || !firestore) return;
    const doctorRef = doc(firestore, 'doctors', editDoctor.id);
    const updatedData = { selectedSlides: slides };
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
            description: `Slides for ${editDoctor.name} have been updated.`,
        });
         // Now update the corresponding presentation record
        await upsertPresentation(editDoctor.id, editDoctor.city);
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
  }

  const handleDeleteDoctor = async () => {
    if (!doctorToDelete || !firestore) return;
    
    const batch = writeBatch(firestore);

    // 1. Reference to the doctor document
    const doctorRef = doc(firestore, 'doctors', doctorToDelete.id);
    
    // 2. Find and reference the associated presentation document
    const presentationsRef = collection(firestore, 'presentations');
    const q = query(presentationsRef, where('doctorId', '==', doctorToDelete.id));

    try {
      // Find the presentation to delete
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        const presentationDocRef = snapshot.docs[0].ref;
        batch.delete(presentationDocRef); // Add presentation deletion to batch
      }

      batch.delete(doctorRef); // Add doctor deletion to batch

      // 3. Commit the batch
      await batch.commit().catch(err => {
        // This simplified error handling is for the batch operation.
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
            {isLoading ? (
                <div className="flex h-64 items-center justify-center">
                    <Loader className="h-8 w-8 animate-spin text-primary" />
                    <p className="ml-4 text-muted-foreground">Loading doctors...</p>
                </div>
            ) : error ? (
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
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {doctors && doctors.length > 0 ? doctors.map((doctor) => (
                <TableRow key={doctor.id}>
                  <TableCell className="font-medium">{doctor.name}</TableCell>
                  <TableCell>{doctor.city}</TableCell>
                  <TableCell>{doctor.selectedSlides.join(', ')}</TableCell>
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
                        <DropdownMenuItem 
                            className="text-red-500 focus:bg-red-500/10 focus:text-red-600"
                            onClick={() => setDoctorToDelete(doctor)}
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
             <EditSlidesForm doctor={editDoctor} onSave={handleEditSlidesSave} />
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

    
