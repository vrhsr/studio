
'use client';

/**
 * @fileoverview This component is the primary admin interface for managing user roles and city assignments.
 * It is protected by an admin-only guard. Non-admin users will see a "Permission Denied" message.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { listAllUsers, setUserRole, setUserCity, bootstrapFirstAdmin } from '@/ai/flows/user-management';
import { useToast } from '@/hooks/use-toast';
import { Loader, Users, ShieldQuestion } from 'lucide-react';
import { z } from 'zod';
import { useCollection } from '@/firebase/firestore/use-collection';
import { collection } from 'firebase/firestore';
import { useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { AddRepDialog } from '../reps/AddRepDialog';
import { Button } from '@/components/ui/button';

const RoleUserSchema = z.object({
  uid: z.string(),
  email: z.string().optional(),
  displayName: z.string().optional(),
  role: z.enum(['admin', 'rep']).optional(),
  city: z.string().optional(),
});
type RoleUser = z.infer<typeof RoleUserSchema>;


export default function UsersPage() {
  const [users, setUsers] = useState<RoleUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user: currentUser, role: currentUserRole, isUserLoading } = useUser();

  const citiesCollection = useMemoFirebase(
    () => (firestore ? collection(firestore, 'cities') : null),
    [firestore]
  );
  const { data: cities, isLoading: isLoadingCities } = useCollection<{name: string}>(citiesCollection);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const userList = await listAllUsers();
      setUsers(userList);
    } catch (e: any) {
      console.error('Failed to fetch users:', e);
      setError('Could not load user data. This is likely a permissions issue with your backend environment. Ensure your service account credentials are set correctly.');
      toast({
        variant: 'destructive',
        title: 'Error fetching users',
        description: e.message || 'An unknown error occurred.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (!isUserLoading && currentUserRole === 'admin') {
      fetchUsers();
    } else if (!isUserLoading) {
      setIsLoading(false);
    }
  }, [fetchUsers, currentUserRole, isUserLoading]);

  const handleBootstrapAdmin = async () => {
    if (!currentUser) {
        toast({ variant: 'destructive', title: 'Not logged in', description: 'You must be logged in to perform this action.' });
        return;
    }
    try {
        const result = await bootstrapFirstAdmin(currentUser.uid);
        if (result.success) {
            toast({
                title: 'Admin Bootstrap Success',
                description: 'Role set to admin. Please log out and log back in for changes to take effect.',
            });
        } else {
            throw new Error(result.message);
        }
    } catch (e: any) {
        console.error('Failed to bootstrap admin:', e);
        toast({
            variant: 'destructive',
            title: 'Admin Bootstrap Failed',
            description: e.message || 'An unknown error occurred.',
        });
    }
  };

  const handleRoleChange = async (uid: string, newRole: 'admin' | 'rep') => {
    try {
      await setUserRole({ uid, role: newRole });
      setUsers((prevUsers) =>
        prevUsers.map((user) =>
          user.uid === uid ? { ...user, role: newRole } : user
        )
      );
      toast({
        title: 'Role Updated',
        description: `User role has been successfully changed to ${newRole}. The user must log out and log back in for the change to take full effect.`,
      });
    } catch (e: any) {
      console.error('Failed to update role:', e);
      toast({
        variant: 'destructive',
        title: 'Failed to update role',
        description: e.message || 'An unknown error occurred.',
      });
    }
  };

  const handleCityChange = async (uid: string, newCity: string) => {
     try {
      await setUserCity({ uid, city: newCity });
      setUsers((prevUsers) =>
        prevUsers.map((user) =>
          user.uid === uid ? { ...user, city: newCity } : user
        )
      );
      toast({
        title: 'City Updated',
        description: `User's city has been successfully changed to ${newCity}. The user must log out and log back in for the change to take full effect.`,
      });
    } catch (e: any) {
      console.error('Failed to update city:', e);
      toast({
        variant: 'destructive',
        title: 'Failed to update city',
        description: e.message || 'An unknown error occurred.',
      });
    }
  };

  const getRoleBadge = (role?: 'admin' | 'rep') => {
    if (role === 'admin') {
      return <Badge variant="destructive">Admin</Badge>;
    }
    if (role === 'rep') {
      return <Badge variant="secondary">Representative</Badge>;
    }
    return <Badge variant="outline">Not Set</Badge>;
  };
  
  if (isUserLoading) {
    return (
      <div className="flex h-64 w-full items-center justify-center">
        <Loader className="h-8 w-8 animate-spin" />
      </div>
    )
  }
  
  // This is the admin-only guard.
  if (currentUserRole !== 'admin') {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="font-headline">Permission Denied & Bootstrap</CardTitle>
                <CardDescription>
                  You do not have the 'admin' role. If you are the first user, you must bootstrap your admin role.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
                <div>
                  <h3 className="font-bold">Current User UID:</h3>
                  <pre className="mt-1 rounded-md bg-muted p-2 font-mono text-xs">{currentUser?.uid || 'Not available'}</pre>
                </div>
                 <div>
                  <h3 className="font-bold">Current User Role (from token claim):</h3>
                  <pre className="mt-1 rounded-md bg-muted p-2 font-mono text-xs">{currentUserRole || 'null'}</pre>
                </div>
                 <div>
                  <h3 className="font-bold">Instructions:</h3>
                  <p>
                    If the role is not 'admin', the bootstrap process failed. The most likely cause is a misconfigured `FIREBASE_SERVICE_ACCOUNT` in your `.env.local` file. Please ensure this is a one-line JSON string, restart the server, and click the button below.
                  </p>
                </div>
                <Button onClick={handleBootstrapAdmin}>Bootstrap Admin Role</Button>
            </CardContent>
        </Card>
    )
  }

  // This is the view for an admin user.
  return (
    <div className="space-y-6">
       <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Users & Roles Management
        </h1>
        <AddRepDialog onRepAdded={fetchUsers} triggerButton={
            <Button><Users className="mr-2 h-4 w-4" /> Add User</Button>
        } />
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">All Users</CardTitle>
          <CardDescription>
            Assign roles and cities to users. These are enforced by Firestore security rules. A user must log out and log back in for changes to take effect.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-8">
                <Loader className="h-5 w-5 animate-spin" />
                <p>Loading users...</p>
            </div>
          ) : error ? (
            <div className="py-8 text-center text-destructive">{error}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Display Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>City</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.uid}>
                    <TableCell className="font-medium">{user.displayName || 'N/A'}</TableCell>
                    <TableCell>{user.email || 'N/A (Phone user)'}</TableCell>
                    <TableCell>
                      <Select
                        value={user.role || ''}
                        onValueChange={(value: 'admin' | 'rep') =>
                          handleRoleChange(user.uid, value)
                        }
                      >
                        <SelectTrigger className="w-40">
                          <SelectValue placeholder="Select role...">
                            {getRoleBadge(user.role)}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="rep">Representative</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                       <Select
                        value={user.city || ''}
                        onValueChange={(value: string) =>
                          handleCityChange(user.uid, value)
                        }
                        disabled={user.role !== 'rep' || isLoadingCities}
                      >
                        <SelectTrigger className="w-40">
                          <SelectValue placeholder="Select city..." />
                        </SelectTrigger>
                        <SelectContent>
                          {isLoadingCities && <div className="flex items-center justify-center p-2"><Loader className="h-4 w-4 animate-spin"/></div>}
                          {cities?.map(city => (
                            <SelectItem key={city.id} value={city.name}>{city.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
