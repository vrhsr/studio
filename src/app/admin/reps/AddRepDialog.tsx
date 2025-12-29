'use client';

import React from 'react';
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
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Loader } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { createUser } from '@/ai/flows/user-management';
import { useFirestore, useMemoFirebase } from '@/firebase';
import { useCollection } from '@/firebase/firestore/use-collection';
import { collection } from 'firebase/firestore';

interface AddRepDialogProps {
  defaultCity?: string;
  onRepAdded: () => void;
  triggerButton: React.ReactNode;
}

export function AddRepDialog({ defaultCity, onRepAdded, triggerButton }: AddRepDialogProps) {
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [city, setCity] = React.useState<string | undefined>(defaultCity);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);

  const { toast } = useToast();

  const firestore = useFirestore();
  const citiesCollection = useMemoFirebase(
    () => (firestore ? collection(firestore, 'cities') : null),
    [firestore]
  );
  const { data: cities, isLoading: isLoadingCities } = useCollection<{name: string}>(citiesCollection);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!city) {
        toast({
            variant: 'destructive',
            title: 'City is required',
            description: 'Please select a city for the representative.',
        })
        return;
    }
    setIsSubmitting(true);
    try {
      await createUser({
        name,
        email,
        phone,
        city,
        role: 'rep',
      });
      toast({
        title: 'Representative Created',
        description: `${name} has been added and an invitation will be sent. They must use the "forgot password" feature to set their password.`,
      });
      onRepAdded();
      setIsDialogOpen(false); // Close the dialog
      // Reset form
      setName('');
      setEmail('');
      setPhone('');
      if (!defaultCity) setCity(undefined);

    } catch (err: any) {
      console.error(err);
      toast({
        variant: 'destructive',
        title: 'Failed to create representative',
        description: err.message || 'An unknown error occurred.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger asChild>{triggerButton}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Representative</DialogTitle>
          <DialogDescription>
            Enter the details for the new representative. Their account will be
            created and they will need to set their password via the "forgot
            password" link on the login page.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="rep-name">Representative Name</Label>
            <Input
              id="rep-name"
              placeholder="e.g., John Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="rep-email">Email Address</Label>
            <Input
              id="rep-email"
              type="email"
              placeholder="e.g., john.doe@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="rep-phone">Phone Number</Label>
            <Input
              id="rep-phone"
              placeholder="+91 12345 67890"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>
           <div>
            <Label htmlFor="rep-city">City</Label>
            <Select value={city} onValueChange={(value) => setCity(value)} disabled={!!defaultCity}>
                <SelectTrigger id="rep-city">
                    <SelectValue placeholder="Select a city" />
                </SelectTrigger>
                <SelectContent>
                    {isLoadingCities && <div className="flex items-center justify-center p-2"><Loader className="h-4 w-4 animate-spin"/></div>}
                    {cities?.map((c) => (
                        <SelectItem key={c.id} value={c.name}>
                        {c.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" type="button">
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="submit"
              disabled={isSubmitting || !name || !email || !phone || !city || isLoadingCities}
            >
              {isSubmitting && (
                <Loader className="mr-2 h-4 w-4 animate-spin" />
              )}
              {isSubmitting ? 'Creating...' : 'Create Representative'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
