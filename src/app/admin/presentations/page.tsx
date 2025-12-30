
'use client';

import React, { useState, useMemo, useTransition } from 'react';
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
import { Download, Search, Loader, FileQuestion, RefreshCcw, MoreHorizontal, Eye } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { useCollection, WithId } from '@/firebase/firestore/use-collection';
import { useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, doc, updateDoc, Timestamp } from 'firebase/firestore';
import { Badge } from '@/components/ui/badge';
import { autoGeneratePPT } from '@/ai/flows/ppt-auto-generation';
import { useToast } from '@/hooks/use-toast';
import { allSlides } from '@/lib/slides';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


type Presentation = { 
  doctorId: string;
  city: string;
  pptUrl?: string;
  updatedAt: Timestamp;
  updatedBy: string;
  dirty: boolean;
  error?: string;
};

type Doctor = {
  id: string;
  name: string;
  city: string;
  selectedSlides: number[];
};

type EnrichedPresentation = WithId<Presentation> & {
  doctorName?: string;
  doctorSlides?: number[];
};


export default function PresentationsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isGenerating, startTransition] = useTransition();
  const [generatingId, setGeneratingId] = useState<string | null>(null);

  const firestore = useFirestore();
  const { user: adminUser } = useUser();
  const { toast } = useToast();

  const presentationsQuery = useMemoFirebase(() => 
    firestore ? collection(firestore, 'presentations') : null, 
    [firestore]
  );
  const doctorsQuery = useMemoFirebase(() => 
    firestore ? collection(firestore, 'doctors') : null, 
    [firestore]
  );

  const { data: presentations, isLoading: isLoadingPresentations, error: presentationsError, forceRefetch } = useCollection<Presentation>(presentationsQuery);
  const { data: doctors, isLoading: isLoadingDoctors } = useCollection<Doctor>(doctorsQuery);

  const isLoading = isLoadingPresentations || isLoadingDoctors;

  const doctorsMap = useMemo(() => {
    if (!doctors) return new Map<string, Omit<Doctor, 'id'>>();
    return new Map(doctors.map(doc => [doc.id, { name: doc.name, city: doc.city, selectedSlides: doc.selectedSlides }]));
  }, [doctors]);

  const enrichedPresentations = useMemo(() => {
    if (!presentations) return [];
    
    const enriched = presentations.map(p => {
      const doctorInfo = doctorsMap.get(p.doctorId);
      return {
        ...p,
        doctorName: doctorInfo?.name || 'Unknown Doctor',
        doctorSlides: doctorInfo?.selectedSlides || []
      }
    });

    if (searchTerm) {
        return enriched.filter(p => 
            (p.doctorName && p.doctorName.toLowerCase().includes(searchTerm.toLowerCase())) ||
            p.city.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }
    return enriched.sort((a, b) => b.updatedAt.toDate().getTime() - a.updatedAt.toDate().getTime());

  }, [presentations, doctorsMap, searchTerm]);

  const getStatusBadge = (presentation: EnrichedPresentation) => {
     if (generatingId === presentation.id) {
        return <Badge variant="default" className="bg-blue-600">Generating...</Badge>
     }
     if (presentation.error) {
        return <Badge variant="destructive" title={presentation.error}>Failed</Badge>;
     }
     if (presentation.dirty) {
        return <Badge variant="secondary">Pending Generation</Badge>;
    }
    if (presentation.pptUrl) {
        return <Badge variant="default">Ready</Badge>;
    }
    return <Badge variant="outline">Unknown</Badge>;
  }

  const handleGenerate = async (presentation: EnrichedPresentation) => {
    if (!firestore || !presentation.doctorSlides || !adminUser) {
        toast({ title: 'Error', description: 'Missing required data to generate.', variant: 'destructive'});
        return;
    }

    setGeneratingId(presentation.id);
    startTransition(async () => {
        try {
            const slideUrls = presentation.doctorSlides
              .map(slideNum => allSlides.find(s => s.number === slideNum)?.url)
              .filter((url): url is string => !!url);
            
            if (slideUrls.length !== presentation.doctorSlides.length) {
              throw new Error('Could not find a URL for every selected slide number.');
            }

            // Call the Genkit flow
            const result = await autoGeneratePPT({
                doctorId: presentation.doctorId,
                slideUrls: slideUrls,
            });

            // Update the presentation document in Firestore
            const presentationRef = doc(firestore, 'presentations', presentation.id);
            await updateDoc(presentationRef, {
                pptUrl: result.pptUrl,
                dirty: false,
                error: null, // Clear any previous error
                updatedAt: Timestamp.now(),
                updatedBy: adminUser.uid,
            }).catch(err => {
                const contextualError = new FirestorePermissionError({ operation: 'update', path: presentationRef.path });
                errorEmitter.emit('permission-error', contextualError);
                throw err;
            });

            toast({ title: 'Success', description: `Presentation for ${presentation.doctorName} generated.`});
            forceRefetch();
        } catch (err: any) {
            console.error("Error generating presentation:", err);
            toast({ title: 'Generation Failed', description: err.message || 'An unknown error occurred.', variant: 'destructive'});
            // Log the error to the document
             const presentationRef = doc(firestore, 'presentations', presentation.id);
             await updateDoc(presentationRef, { error: err.message || 'Unknown error', dirty: false });
             forceRefetch();
        } finally {
            setGeneratingId(null);
        }
    });
  }
  
  const handleRegenerate = async (presentation: EnrichedPresentation) => {
    if (!firestore || !adminUser) return;

    const presentationRef = doc(firestore, 'presentations', presentation.id);
    const updateData = {
      dirty: true,
      updatedAt: Timestamp.now(),
      updatedBy: adminUser.uid,
      error: null, // Clear previous errors when marking for regeneration
    };
    try {
      await updateDoc(presentationRef, updateData).catch(err => {
        const contextualError = new FirestorePermissionError({ operation: 'update', path: presentationRef.path, requestResourceData: updateData });
        errorEmitter.emit('permission-error', contextualError);
        throw err;
      });
      toast({
        title: 'Marked for Regeneration',
        description: `Presentation for ${presentation.doctorName} is now pending generation.`
      });
      forceRefetch();
    } catch(err) {
      console.error("Error marking for regeneration:", err);
      toast({ title: 'Error', description: 'Could not mark for regeneration.', variant: 'destructive' });
    }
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
                  <TableRow key={presentation.id} className={generatingId === presentation.id ? 'opacity-50' : ''}>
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
                    <TableCell className="text-right space-x-2">
                       {presentation.dirty || presentation.error ? (
                         <Button 
                            variant="secondary" 
                            size="sm" 
                            onClick={() => handleGenerate(presentation)}
                            disabled={isGenerating}
                        >
                          {generatingId === presentation.id ? (
                            <Loader className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                             <RefreshCcw className="mr-2 h-4 w-4" />
                          )}
                          Generate
                        </Button>
                       ) : (
                        <>
                            <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => window.open(`https://docs.google.com/gview?url=${encodeURIComponent(presentation.pptUrl || '')}&embedded=true`, '_blank')}
                                disabled={!presentation.pptUrl || isGenerating}
                            >
                                <Eye className="mr-2 h-4 w-4" />
                                View
                            </Button>
                            <Button 
                                variant="default" 
                                size="sm" 
                                asChild={!!presentation.pptUrl}
                                disabled={!presentation.pptUrl || isGenerating}
                            >
                                <a href={presentation.pptUrl} download={`${presentation.doctorName?.replace(/ /g, '_')}_presentation.pptx`}>
                                <Download className="mr-2 h-4 w-4" />
                                Download
                                </a>
                            </Button>
                        </>
                       )}
                       <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0" disabled={isGenerating}>
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem 
                                onClick={() => handleRegenerate(presentation)}
                                disabled={presentation.dirty || isGenerating}
                            >
                              <RefreshCcw className="mr-2 h-4 w-4" /> Mark for Regeneration
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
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
