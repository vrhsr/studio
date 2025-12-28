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
import { Stethoscope, ArrowLeft } from 'lucide-react';

export default function RepLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    // In a real app, you'd trigger Firebase phone auth here.
    console.log(`Sending OTP to ${phoneNumber}`);
    setStep('otp');
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    // In a real app, you'd verify the OTP.
    // On success, redirect to the rep dashboard.
    router.push('/rep');
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="relative w-full max-w-md border-border shadow-2xl">
        <Button variant="ghost" size="icon" className="absolute left-4 top-4" asChild>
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
                  placeholder="+1 555-555-5555"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="bg-background"
                />
              </div>
              <Button type="submit" className="w-full bg-primary py-6 text-base font-bold text-primary-foreground hover:bg-primary/90">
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
              <Button type="submit" className="w-full bg-primary py-6 text-base font-bold text-primary-foreground hover:bg-primary/90">
                Verify & Login
              </Button>
              <Button variant="link" onClick={() => setStep('phone')}>
                Use a different number
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
