'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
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
import { PlusCircle, Edit, ArrowLeft, Loader } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
  DialogClose
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { City, CITIES } from '@/lib/cities';
import { useToast } from '@/hooks/use-toast';
import { createUser } from '@/ai/flows/user-management';


// Mock data, to be replaced with Firestore data
const allReps = [
  { id: '1', name: 'Rahul Kumar', city: 'HOSUR', status: 'active', phone: '+919876543210' },
  { id: '2', name: 'Priya Sharma', city: 'DHARMAPURI', status: 'active', phone: '+919876543211' },
  { id: '3', name: 'Anjali Singh', city: 'SALEM', status: 'inactive', phone: '+919876543212' },
  { id: '4', name: 'Suresh Verma', city: 'HOSUR', status: 'active', phone: '+919876543213' },
  { id: '5', name: 'Deepa Iyer', city: 'KALLAKURICHI', status: 'active', phone: '+919876543214' },
  { id: '6', name: 'Manoj Reddy', city: 'SALEM', status: 'active', phone: '+919876543215' },
];

type Rep = (typeof allReps)[0];

function AddRepForm({ city, onRepAdded }: { city: City, onRepAdded: () => void }) {
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);

  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
        await createUser({
            name,
            email,
            phone,
            city,
            role: 'rep'
        });
        toast({
            title: 'Representative Created',
            description: `${name} has been added and an invitation will be sent. They must use the "forgot password" feature to set their password.`,
        });
        onRepAdded(); // This will trigger a re-fetch of users on the parent page
        setIsDialogOpen(false); // Close the dialog
    } catch(err: any) {
        console.error(err);
        toast({
            variant: 'destructive',
            title: 'Failed to create representative',
            description: err.message || 'An unknown error occurred.',
        })
    } finally {
        setIsSubmitting(false);
    }
  }

  return (
     <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Rep
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Representative to {city}</DialogTitle>
           <DialogDescription>
            Enter the details for the new representative. Their account will be created and they will need to set their password via the "forgot password" link on the login page.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <Label htmlFor="rep-name">Representative Name</Label>
                <Input id="rep-name" placeholder="e.g., John Doe" value={name} onChange={e => setName(e.target.value)} required />
            </div>
            <div>
                <Label htmlFor="rep-email">Email Address</Label>
                <Input id="rep-email" type="email" placeholder="e.g., john.doe@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            <div>
                <Label htmlFor="rep-phone">Phone Number</Label>
                <Input id="rep-phone" placeholder="+91 12345 67890" value={phone} onChange={e => setPhone(e.target.value)} required />
            </div>
            <DialogFooter>
                <DialogClose asChild>
                    <Button variant="outline" type="button">Cancel</Button>
                </DialogClose>
                <Button type="submit" disabled={isSubmitting || !name || !email || !phone}>
                    {isSubmitting && <Loader className="mr-2 h-4 w-4 animate-spin" />}
                    {isSubmitting ? 'Creating...' : 'Create Representative'}
                </Button>
            </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function RepsForCityPage() {
  const params = useParams();
  const city = decodeURIComponent(params.city as string);

  const reps = React.useMemo(
    () =>
      allReps
        .filter((rep) => rep.city === city)
        .sort((a, b) => {
          if (a.status === 'active' && b.status !== 'active') return -1;
          if (a.status !== 'active' && b.status === 'active') return 1;
          return a.name.localeCompare(b.name);
        }),
    [city]
  );
  
  const handleRepAdded = () => {
    // In a real implementation with Firestore, you would re-fetch the data here.
    // For now, we can just log it.
    console.log("A new representative has been added. Refreshing data...");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/admin/reps">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="font-headline text-3xl font-bold tracking-tight">
            Reps for <span className="text-primary">{city}</span>
          </h1>
        </div>
        <AddRepForm city={city as City} onRepAdded={handleRepAdded} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">
            {reps.length} Representative{reps.length === 1 ? '' : 's'} in {city}
          </CardTitle>
          <CardDescription>
            This is a list of representatives assigned to this city. Use the button above to add a new one.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rep Name</TableHead>
                <TableHead>Phone Number</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reps.map((rep) => (
                <TableRow key={rep.id}>
                  <TableCell className="font-medium">{rep.name}</TableCell>
                  <TableCell>{rep.phone}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        rep.status === 'active' ? 'default' : 'destructive'
                      }
                    >
                      {rep.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon">
                      <Edit className="h-4 w-4" />
                      <span className="sr-only">Edit Rep</span>
                    </Button>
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
