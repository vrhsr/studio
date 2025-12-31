
'use client';

import React, { useMemo, useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader, PlusCircle, FileQuestion, Send } from 'lucide-react';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { collection, query, where, Timestamp, addDoc } from 'firebase/firestore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHeader, TableRow, TableHead } from '@/components/ui/table';
import { format, formatDistanceToNow } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

type Doctor = { id: string; name: string; city: string };
type UserProfile = { city: string };
type Request = { doctorId: string; status: 'pending' | 'approved' | 'rejected'; createdAt: Timestamp; change: string };

function RequestChangeDialog({ doctors, repId, onSubmitted }: { doctors: Doctor[], repId: string, onSubmitted: () => void }) {
  const [doctorId, setDoctorId] = useState('');
  const [changeRequest, setChangeRequest] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const firestore = useFirestore();

  const handleSubmit = async () => {
    if (!firestore || !doctorId || !changeRequest.trim()) return;
    
    setIsSubmitting(true);
    const requestsCollection = collection(firestore, 'requests');
    const newRequest = {
        repId: repId,
        doctorId: doctorId,
        change: changeRequest.trim(),
        status: 'pending' as const,
        createdAt: Timestamp.now()
    };

    try {
        await addDoc(requestsCollection, newRequest).catch(err => {
            const contextualError = new FirestorePermissionError({
                operation: 'create',
                path: requestsCollection.path,
                requestResourceData: newRequest
            });
            errorEmitter.emit('permission-error', contextualError);
            throw err;
        });

        toast({
            title: "Request Submitted",
            description: "Your change request has been sent to the admin for review.",
        });
        onSubmitted();
        setIsOpen(false);
        setDoctorId('');
        setChangeRequest('');

    } catch (err) {
        console.error("Error submitting request:", err);
        toast({
            variant: "destructive",
            title: "Submission Failed",
            description: "Could not submit your request. Check console for details.",
        });
    } finally {
        setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" /> New Request
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Request a Slide Change</DialogTitle>
          <DialogDescription>
            Select a doctor and describe the changes you would like to be made to their presentation. This will be sent to an admin for approval.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
            <div>
                <Label htmlFor="doctor-select">Doctor</Label>
                <Select value={doctorId} onValueChange={setDoctorId}>
                    <SelectTrigger id="doctor-select">
                        <SelectValue placeholder="Select a doctor..." />
                    </SelectTrigger>
                    <SelectContent>
                        {doctors.map(doc => (
                            <SelectItem key={doc.id} value={doc.id}>
                                {doc.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div>
                <Label htmlFor="change-description">Requested Change</Label>
                <Textarea 
                    id="change-description"
                    placeholder="e.g., 'Please add slide #15 and remove slide #22 for Dr. Smith.'"
                    value={changeRequest}
                    onChange={(e) => setChangeRequest(e.target.value)}
                    rows={4}
                />
            </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button onClick={handleSubmit} disabled={isSubmitting || !doctorId || !changeRequest.trim()}>
            {isSubmitting && <Loader className="mr-2 h-4 w-4 animate-spin" />}
            Submit Request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function RepRequestsPage() {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(
    () => (user?.uid ? doc(firestore!, 'users', user.uid) : null),
    [firestore, user?.uid]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  const doctorsQuery = useMemoFirebase(() => {
    if (!firestore || !userProfile?.city) return null;
    return query(collection(firestore, 'doctors'), where('city', '==', userProfile.city));
  }, [firestore, userProfile?.city]);

  const requestsQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return query(collection(firestore, 'requests'), where('repId', '==', user.uid));
  }, [firestore, user?.uid]);

  const { data: doctors, isLoading: isLoadingDoctors } = useCollection<Doctor>(doctorsQuery);
  const { data: requests, isLoading: isLoadingRequests, forceRefetch } = useCollection<Request>(requestsQuery);

  const isLoading = isAuthLoading || isProfileLoading || isLoadingDoctors || isLoadingRequests;
  const doctorMap = useMemo(() => new Map(doctors?.map(d => [d.id, d.name])), [doctors]);

  const sortedRequests = useMemo(() => {
    return requests?.sort((a,b) => b.createdAt.toDate().getTime() - a.createdAt.toDate().getTime()) || [];
  }, [requests]);

  const getStatusBadge = (status: Request['status']) => {
    switch (status) {
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>;
      case 'approved':
        return <Badge className="bg-green-100 text-green-800">Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
    }
  };


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          My Change Requests
        </h1>
        {doctors && user && (
          <RequestChangeDialog doctors={doctors} repId={user.uid} onSubmitted={forceRefetch} />
        )}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Request History</CardTitle>
          <CardDescription>Track the status of all the slide change requests you have submitted.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader className="h-8 w-8 animate-spin text-primary" />
              <p className="ml-4 text-muted-foreground">Loading requests...</p>
            </div>
          ) : (
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Doctor</TableHead>
                        <TableHead>Request</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Status</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {sortedRequests.length > 0 ? sortedRequests.map(req => (
                        <TableRow key={req.id}>
                            <TableCell className="font-medium">{doctorMap.get(req.doctorId) || 'Unknown Doctor'}</TableCell>
                            <TableCell className="text-muted-foreground max-w-md truncate">{req.change}</TableCell>
                            <TableCell>
                                <span title={format(req.createdAt.toDate(), 'PPP p')}>
                                    {formatDistanceToNow(req.createdAt.toDate(), { addSuffix: true })}
                                </span>
                            </TableCell>
                            <TableCell>{getStatusBadge(req.status)}</TableCell>
                        </TableRow>
                    )) : (
                        <TableRow>
                            <TableCell colSpan={4} className="h-48 text-center text-muted-foreground">
                                <div className="flex flex-col items-center justify-center">
                                    <FileQuestion className="h-12 w-12 text-muted-foreground/50" />
                                    <h3 className="mt-4 text-lg font-semibold">No Requests Found</h3>
                                    <p className="mt-1 text-sm">
                                        Click "New Request" to ask for a change.
                                    </p>
                                </div>
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
