import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Stethoscope } from 'lucide-react';

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-gradient-to-br from-background to-blue-50">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Stethoscope className="h-8 w-8" />
          </div>
          <CardTitle className="font-headline text-3xl">SPICASG Portal</CardTitle>
          <CardDescription>
            Automated PPT generation for medical representatives.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col space-y-4">
            <Button
              asChild
              size="lg"
              className="w-full py-6 text-base font-bold"
            >
              <Link href="/admin-login">Admin Login</Link>
            </Button>
            <Button
              asChild
              variant="secondary"
              size="lg"
              className="w-full py-6 text-base font-bold"
            >
              <Link href="/rep-login">Representative Login</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
