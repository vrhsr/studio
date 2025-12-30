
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { listAllUsers, setUserRole, setUserCity, bootstrapFirstAdmin, deleteUser } from '@/ai/flows/user-management';
import { useToast } from '@/hooks/use-toast';
import { Loader, Users, ShieldQuestion, MoreHorizontal, Trash2 } from 'lucide-react';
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
  phone: z.string().optional(),
  role: z.enum(['admin', 'rep']).optional(),
  city: z.string().optional(),
});
type RoleUser = z.infer<typeof RoleUserSchema>;

type City = { id: string, name: string };


export default function UsersPage() {
  const [users, setUsers] = useState<RoleUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user: currentUser, role: currentUserRole, isUserLoading } = useUser();
  const [isBootstrapping, setIsBootstrapping] = useState(false);
  const [userToDelete, setUserToDelete] = useState<RoleUser | null>(null);

  const citiesCollection = useMemoFirebase(
    () => (firestore ? collection(firestore, 'cities') : null),
    [firestore]
  );
  const { data: cities, isLoading: isLoadingCities } = useCollection<City>(citiesCollection);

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
  
  const handleBootstrap = async () => {
    if (!currentUser) {
        toast({ variant: "destructive", title: "Not logged in", description: "You must be logged in to bootstrap the admin role." });
        return;
    }
    setIsBootstrapping(true);
    try {
        const result = await bootstrapFirstAdmin(currentUser.uid);
        if (result.success) {
            toast({
                title: "Bootstrap Successful!",
                description: "Admin role granted. Please log out and log back in for the changes to take effect.",
            });
        } else {
             toast({
                variant: "destructive",
                title: "Bootstrap Failed",
                description: result.message || "The bootstrap process failed. Check the logs.",
            });
        }
    } catch (e: any) {
        console.error("Bootstrap error:", e);
        toast({
            variant: "destructive",
            title: "Bootstrap Error",
            description: e.message || "An unexpected error occurred during bootstrap.",
        });
    } finally {
        setIsBootstrapping(false);
    }
  };

  const handleRoleChange = async (uid: string, newRole: 'admin' | 'rep') => {
    if (uid === currentUser?.uid) {
        toast({
            variant: 'destructive',
            title: 'Action not allowed',
            description: 'For security, you cannot change your own role.',
        });
        // Revert the UI optimistically if needed, although the Select's value should still be the old one
        return;
    }

    try {
      await setUserRole({ uid, role: newRole });
      setUsers((prevUsers) =>
        prevUsers.map((user) =>
          user.uid === uid ? { ...user, role: newRole, city: user.role === 'admin' ? undefined : user.city } : user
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

  const handleDeleteUser = async () => {
    if (!userToDelete) return;

    try {
      await deleteUser({ uid: userToDelete.uid });
      setUsers((prevUsers) => prevUsers.filter((user) => user.uid !== userToDelete.uid));
      toast({
        title: 'User Deleted',
        description: `${userToDelete.displayName || userToDelete.email} has been successfully deleted.`,
      });
    } catch (e: any) {
      console.error('Failed to delete user:', e);
      toast({
        variant: 'destructive',
        title: 'Failed to Delete User',
        description: e.message || 'An unknown error occurred.',
      });
    } finally {
      setUserToDelete(null);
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
                <CardTitle className="flex items-center gap-2 font-headline"><ShieldQuestion /> Permission Denied</CardTitle>
                <CardDescription>
                  You do not have the necessary permissions to view this page. This is because your account does not have the 'admin' role.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <p className="mb-4">To solve this, click the button below to grant the admin role to your account. You only need to do this once. After clicking, you must log out and log back in.</p>
                <Button onClick={handleBootstrap} disabled={isBootstrapping}>
                    {isBootstrapping && <Loader className="mr-2 h-4 w-4 animate-spin" />}
                    Bootstrap Admin Role
                </Button>
            </CardContent>
        </Card>
    )
  }

  // This is the view for an admin user.
  return (
    <div className="space-y-6">
       <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Users &amp; Roles Management
        </h1>
        <AddRepDialog 
            cities={cities || []} 
            isLoadingCities={isLoadingCities}
            onRepAdded={fetchUsers} 
            triggerButton={
              <Button><Users className="mr-2 h-4 w-4" /> Add User</Button>
            } 
        />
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
                  <TableHead>Phone</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.uid}>
                    <TableCell className="font-medium">{user.displayName || 'N/A'}</TableCell>
                    <TableCell>{user.email || 'N/A'}</TableCell>
                    <TableCell>{user.phone || 'N/A'}</TableCell>
                    <TableCell>
                      <Select
                        value={user.role || ''}
                        onValueChange={(value: 'admin' | 'rep') =>
                          handleRoleChange(user.uid, value)
                        }
                        disabled={user.uid === currentUser?.uid}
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
                    <TableCell className="text-right">
                       {user.uid !== currentUser?.uid && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-red-500 focus:bg-red-500/10 focus:text-red-600"
                              onClick={() => setUserToDelete(user)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete User
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                       )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!userToDelete} onOpenChange={(open) => !open && setUserToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the user account
              for <span className="font-bold">{userToDelete?.displayName || userToDelete?.email}</span> and remove all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteUser} className="bg-destructive hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
