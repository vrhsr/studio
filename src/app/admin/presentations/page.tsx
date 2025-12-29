'use client';

import React, { useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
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
import { Download, Search } from 'lucide-react';
import { format } from 'date-fns';

// Mock data, to be replaced with Firestore data
const presentationsData = [
  {
    id: '1',
    doctorName: 'Dr. Evelyn Reed',
    city: 'HOSUR',
    updatedAt: new Date(),
    pptUrl: '#',
  },
  {
    id: '2',
    doctorName: 'Dr. Samuel Chen',
    city: 'DHARMAPURI',
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
    pptUrl: '#',
  },
  {
    id: '3',
    doctorName: 'Dr. Isabella Vance',
    city: 'SALEM',
    updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
    pptUrl: '#',
  },
  {
    id: '4',
    doctorName: 'Dr. Marcus Bell',
    city: 'HOSUR',
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
    pptUrl: '#',
  },
  {
    id: '5',
    doctorName: 'Dr. Priya Patel',
    city: 'KALLAKURICHI',
    updatedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
    pptUrl: '#',
  },
];

type Presentation = (typeof presentationsData)[0];

export default function PresentationsPage() {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredPresentations = presentationsData.filter((p) =>
    p.doctorName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Manage Presentations
        </h1>
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by doctor name..."
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Presentations Library</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doctor Name</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Last Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPresentations.length > 0 ? (
                filteredPresentations.map((presentation) => (
                  <TableRow key={presentation.id}>
                    <TableCell className="font-medium">
                      {presentation.doctorName}
                    </TableCell>
                    <TableCell>{presentation.city}</TableCell>
                    <TableCell>
                      {format(presentation.updatedAt, 'PPP p')}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <a href={presentation.pptUrl} download>
                          <Download className="mr-2 h-4 w-4" />
                          Download
                        </a>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No presentations found for "{searchTerm}".
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
