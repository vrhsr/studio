
'use client';

import React, { useMemo, useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Loader, Check, X, FileQuestion, MessageSquareQuote } from 'lucide-react';
import { useCollection, WithId } from '@/firebase/firestore/use-collection';
import { collection, doc, updateDoc, Timestamp } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow, format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { listAllUsers } from '../users/actions';
import useSWR from 'swr';

type Request = {
  repId: string;
  doctorId: string;
  change: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Timestamp;
};

type Doctor = { name: string };
type User = { displayName: string };

type EnrichedRequest = WithId<Request> & {
  doctorName?: string;
  repName?: string;
};

export default function AdminRequestsPage() {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState<string | null>(null);

  // Data fetching
  const { data: allUsers, isLoading: isLoadingUsersSWR } = useSWR('allUsers', listAllUsers);
  const requestsCollection = useMemo(() => firestore ? collection(firestore, 'requests') : null, [firestore]);
  const doctorsCollection = useMemo(() => firestore ? collection(firestore, 'doctors') : null, [firestore]);
  
  const { data: requests, isLoading: isLoadingRequests, forceRefetch: refetchRequests } = useCollection<Request>(requestsCollection);
  const { data: doctors, isLoading: isLoadingDoctors } = useCollection<Doctor>(doctorsCollection);

  const isLoading = isLoadingRequests || isLoadingUsersSWR || isLoadingDoctors;

  // Memoized maps for efficient lookups
  const userMap = useMemo(() => new Map(allUsers?.map(u => [u.uid, u])), [allUsers]);
  const doctorMap = useMemo(() => new Map(doctors?.map(d => [d.id, d])), [doctors]);

  const enrichedRequests = useMemo(() => {
    if (!requests) return [];
    return requests
      .map(req => ({
        ...req,
        doctorName: doctorMap.get(req.doctorId)?.name || 'Unknown Doctor',
        repName: userMap.get(req.repId)?.displayName || 'Unknown Rep',
      }))
      .sort((a, b) => b.createdAt.toDate().getTime() - a.createdAt.toDate().getTime());
  }, [requests, userMap, doctorMap]);
  
  const handleUpdateRequestStatus = async (requestId: string, newStatus: 'approved' | 'rejected') => {
    if (!firestore) return;
    
    setIsSubmitting(requestId);
    try {
        const requestRef = doc(firestore, 'requests', requestId);
        await updateDoc(requestRef, { status: newStatus });
        
        toast({
            title: `Request ${newStatus.charAt(0).toUpperCase() + newStatus.slice(1)}`,
            description: `The change request has been marked as ${newStatus}.`,
        });
        refetchRequests(); // Re-fetch to update the UI
    } catch(err) {
        console.error("Error updating request status:", err);
        toast({
            variant: "destructive",
            title: "Update Failed",
            description: "Could not update the request status. Check console for details.",
        });
    } finally {
        setIsSubmitting(null);
    }
  }
  
  const getStatusBadge = (status: Request['status']) => {
    switch (status) {
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>;
      case 'approved':
        return <Badge className="bg-green-100 text-green-800">Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Change Requests
        </h1>
      </div>
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Review Slide Change Requests</CardTitle>
          <CardDescription>
            Approve or reject requests submitted by representatives to modify doctor presentations.
          </CardDescription>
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
                  <TableHead>Requested By</TableHead>
                  <TableHead>Request Details</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {enrichedRequests.length > 0 ? (
                  enrichedRequests.map(req => (
                    <TableRow key={req.id}>
                      <TableCell className="font-medium">{req.doctorName}</TableCell>
                      <TableCell className="text-muted-foreground">{req.repName}</TableCell>
                      <TableCell className="max-w-sm">
                        <div className="flex items-start gap-2 text-sm">
                            <MessageSquareQuote className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0"/>
                            <p className="truncate" title={req.change}>{req.change}</p>
                        </div>
                      </TableCell>
                       <TableCell className="text-muted-foreground">
                        <span title={format(req.createdAt.toDate(), 'PPP p')}>
                            {formatDistanceToNow(req.createdAt.toDate(), { addSuffix: true })}
                        </span>
                       </TableCell>
                      <TableCell>{getStatusBadge(req.status)}</TableCell>
                      <TableCell className="text-right">
                        {req.status === 'pending' ? (
                          <div className="flex justify-end gap-2">
                            <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => handleUpdateRequestStatus(req.id, 'rejected')}
                                disabled={!!isSubmitting}
                            >
                                {isSubmitting === req.id ? <Loader className="h-4 w-4 animate-spin"/> : <X className="mr-2 h-4 w-4" />}
                                Reject
                            </Button>
                            <Button 
                                size="sm"
                                onClick={() => handleUpdateRequestStatus(req.id, 'approved')}
                                disabled={!!isSubmitting}
                            >
                                {isSubmitting === req.id ? <Loader className="h-4 w-4 animate-spin"/> : <Check className="mr-2 h-4 w-4" />}
                                Approve
                            </Button>
                          </div>
                        ) : (
                            <span className="text-xs text-muted-foreground italic">No actions</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-48 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center">
                        <FileQuestion className="h-12 w-12 text-muted-foreground/50" />
                        <h3 className="mt-4 text-lg font-semibold">No Requests Found</h3>
                        <p className="mt-1 text-sm">There are no pending or past requests to review.</p>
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
