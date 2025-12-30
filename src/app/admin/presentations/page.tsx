
'use client';

import React, { useState, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Download, Search, Loader, FileQuestion, RefreshCcw } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { useCollection, WithId } from '@/firebase/firestore/use-collection';
import { useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where, Timestamp } from 'firebase/firestore';
import { Badge } from '@/components/ui/badge';

type Presentation = { 
  doctorId: string;
  city: string;
  pptUrl?: string;
  updatedAt: Timestamp;
  updatedBy: string;
  dirty: boolean;
};

type Doctor = {
  name: string;
  city: string;
};

type EnrichedPresentation = WithId<Presentation> & {
  doctorName?: string;
};


export default function PresentationsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const firestore = useFirestore();

  const presentationsQuery = useMemoFirebase(() => 
    firestore ? collection(firestore, 'presentations') : null, 
    [firestore]
  );
  const doctorsQuery = useMemoFirebase(() => 
    firestore ? collection(firestore, 'doctors') : null, 
    [firestore]
  );

  const { data: presentations, isLoading: isLoadingPresentations, error: presentationsError } = useCollection<Presentation>(presentationsQuery);
  const { data: doctors, isLoading: isLoadingDoctors } = useCollection<Doctor>(doctorsQuery);

  const isLoading = isLoadingPresentations || isLoadingDoctors;

  const doctorsMap = useMemo(() => {
    if (!doctors) return new Map<string, string>();
    return new Map(doctors.map(doc => [doc.id, doc.name]));
  }, [doctors]);

  const enrichedPresentations = useMemo(() => {
    if (!presentations) return [];
    
    const enriched = presentations.map(p => ({
      ...p,
      doctorName: doctorsMap.get(p.doctorId) || 'Unknown Doctor'
    }));

    if (searchTerm) {
        return enriched.filter(p => 
            p.doctorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.city.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }
    return enriched;

  }, [presentations, doctorsMap, searchTerm]);

  const getStatusBadge = (presentation: EnrichedPresentation) => {
    if (presentation.dirty) {
        return <Badge variant="secondary">Pending Generation</Badge>;
    }
    if (presentation.pptUrl) {
        return <Badge variant="default">Ready</Badge>;
    }
    return <Badge variant="outline">Unknown</Badge>;
  }

  const handleGenerate = (presentationId: string) => {
    // Placeholder for triggering regeneration flow
    console.log(`Triggering regeneration for presentation ${presentationId}`);
    // In a real scenario, this would call a Genkit flow.
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Manage Presentations
        </h1>
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by doctor or city..."
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Presentations Library</CardTitle>
          <CardDescription>View, download, or regenerate presentations for doctors.</CardDescription>
        </CardHeader>
        <CardContent>
           {isLoading ? (
                <div className="flex h-64 items-center justify-center">
                    <Loader className="h-8 w-8 animate-spin text-primary" />
                    <p className="ml-4 text-muted-foreground">Loading presentations...</p>
                </div>
            ) : presentationsError ? (
                <div className="py-8 text-center text-destructive">
                    Failed to load presentations. This may be a security rule issue. Check the console.
                </div>
            ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doctor Name</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Last Updated</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {enrichedPresentations.length > 0 ? (
                enrichedPresentations.map((presentation) => (
                  <TableRow key={presentation.id}>
                    <TableCell className="font-medium">
                      {presentation.doctorName}
                    </TableCell>
                    <TableCell>{presentation.city}</TableCell>
                    <TableCell>
                      {presentation.updatedAt ? (
                        <span title={format(presentation.updatedAt.toDate(), 'PPP p')}>
                            {formatDistanceToNow(presentation.updatedAt.toDate(), { addSuffix: true })}
                        </span>
                      ) : 'N/A'}
                    </TableCell>
                    <TableCell>
                        {getStatusBadge(presentation)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        asChild={!!presentation.pptUrl}
                        disabled={!presentation.pptUrl}
                      >
                        <a href={presentation.pptUrl} download>
                          <Download className="mr-2 h-4 w-4" />
                          Download
                        </a>
                      </Button>
                       {presentation.dirty && (
                         <Button 
                            variant="secondary" 
                            size="sm" 
                            onClick={() => handleGenerate(presentation.id)}
                            className="ml-2"
                        >
                          <RefreshCcw className="mr-2 h-4 w-4" />
                          Generate
                        </Button>
                       )}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="h-48 text-center text-muted-foreground"
                  >
                    <div className="flex flex-col items-center justify-center">
                        <FileQuestion className="h-12 w-12 text-muted-foreground/50"/>
                        <h3 className="mt-4 text-lg font-semibold">No Presentations Found</h3>
                        <p className="mt-1 text-sm">
                            {searchTerm 
                                ? `No presentations match your search for "${searchTerm}".`
                                : "Assign slides to a doctor to create a presentation."
                            }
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

