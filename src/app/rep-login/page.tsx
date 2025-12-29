'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Stethoscope, ArrowLeft, Chrome } from 'lucide-react';
import { useAuth } from '@/firebase';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
} from 'firebase/auth';
import { Separator } from '@/components/ui/separator';

export default function RepLoginPage() {
  const router = useRouter();
  const auth = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!auth) {
      setError('Authentication service is not available.');
      return;
    }

    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.push('/rep');
    } catch (err: any) {
      handleAuthError(err);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    if (!auth) {
      setError('Authentication service is not available.');
      return;
    }
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      router.push('/rep');
    } catch (err: any) {
      handleAuthError(err);
    }
  };

  const handleAuthError = (err: any) => {
    console.error(err);
    switch (err.code) {
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        setError('Invalid email or password. Please try again.');
        break;
      case 'auth/invalid-email':
        setError('Please enter a valid email address.');
        break;
      case 'auth/too-many-requests':
        setError(
          'Access to this account has been temporarily disabled due to many failed login attempts. You can try again later.'
        );
        break;
      case 'auth/configuration-not-found':
      case 'auth/operation-not-allowed':
        setError(
          'This sign-in method is not enabled. Please enable Email/Password and Google sign-in in your Firebase project console.'
        );
        break;
      case 'auth/popup-closed-by-user':
        setError('Sign-in process was cancelled.');
        break;
      default:
        setError('An unexpected error occurred. Please try again.');
        break;
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="relative w-full max-w-md border-border shadow-2xl">
        <Button
          variant="ghost"
          size="icon"
          className="absolute left-4 top-4"
          asChild
        >
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back</span>
          </Link>
        </Button>
        <CardHeader className="pt-12 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Stethoscope className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="font-headline text-3xl">
            Representative Login
          </CardTitle>
          <CardDescription>
            Access your sales and presentation portal.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="rep@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-background"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                className="bg-background"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-primary py-6 text-base font-bold text-primary-foreground hover:bg-primary/90"
            >
              Login
            </Button>
          </form>

          <div className="my-4 flex items-center">
            <Separator className="flex-1" />
            <span className="mx-4 text-xs uppercase text-muted-foreground">
              Or
            </span>
            <Separator className="flex-1" />
          </div>

          <Button
            variant="outline"
            className="w-full py-6 text-base font-bold"
            onClick={handleGoogleLogin}
          >
            <Chrome className="mr-2 h-5 w-5" />
            Sign in with Google
          </Button>

          {error && (
            <p className="mt-4 text-center text-sm text-destructive">
              {error}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
