'use client';

import { useState, useEffect } from 'react';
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
import { Stethoscope, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/firebase';
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
} from 'firebase/auth';

export default function RepLoginPage() {
  const router = useRouter();
  const auth = useAuth();
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmationResult, setConfirmationResult] =
    useState<ConfirmationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Set up reCAPTCHA verifier
  useEffect(() => {
    if (!auth) return;
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(
        auth,
        'recaptcha-container',
        {
          size: 'invisible',
          callback: (response: any) => {
            // reCAPTCHA solved, allow signInWithPhoneNumber.
          },
        }
      );
    }
  }, [auth]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!auth) {
      setError('Authentication service is not available.');
      return;
    }
    try {
      const verifier = window.recaptchaVerifier;
      const result = await signInWithPhoneNumber(auth, phoneNumber, verifier);
      setConfirmationResult(result);
      setStep('otp');
    } catch (err: any) {
      console.error(err);
      switch (err.code) {
        case 'auth/operation-not-allowed':
          setError(
            'Phone number sign-in is not enabled. Please enable it in your Firebase project console.'
          );
          break;
        case 'auth/invalid-phone-number':
          setError('The phone number is not valid. Please check and try again.');
          break;
        case 'auth/billing-not-enabled':
          setError(
            'This project must be on a billing-enabled plan (Blaze) to send SMS. Please upgrade your Firebase project.'
          );
          break;
        default:
          setError(
            'Failed to send OTP. Please check the phone number and try again.'
          );
          break;
      }
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!confirmationResult) {
      setError('Could not verify OTP. Please try sending it again.');
      return;
    }
    try {
      await confirmationResult.confirm(otp);
      // On success, onAuthStateChanged in the provider will handle the user state
      // and redirect logic could be placed in a wrapper component that checks auth state.
      // For now, we redirect directly.
      router.push('/rep');
    } catch (err: any) {
      console.error(err);
       switch (err.code) {
        case 'auth/invalid-verification-code':
          setError('The OTP you entered is invalid. Please try again.');
          break;
        default:
          setError('Failed to verify OTP. Please try again.');
          break;
      }
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="relative w-full max-w-md border-border shadow-2xl">
        <div id="recaptcha-container"></div>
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
            Login with your registered phone number.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === 'phone' ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+91 12345 67890"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="bg-background"
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-primary py-6 text-base font-bold text-primary-foreground hover:bg-primary/90"
              >
                Send OTP
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="otp">Enter OTP</Label>
                <Input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="123456"
                  required
                  className="bg-background"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                />
                <p className="pt-1 text-sm text-muted-foreground">
                  An OTP has been sent to {phoneNumber}.
                </p>
              </div>
              <Button
                type="submit"
                className="w-full bg-primary py-6 text-base font-bold text-primary-foreground hover:bg-primary/90"
              >
                Verify & Login
              </Button>
              <Button variant="link" onClick={() => setStep('phone')}>
                Use a different number
              </Button>
            </form>
          )}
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

// Add a declaration for the recaptchaVerifier on the window object
declare global {
  interface Window {
    recaptchaVerifier: RecaptchaVerifier;
  }
}
