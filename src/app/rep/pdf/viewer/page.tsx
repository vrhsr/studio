'use client';

import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

function PDFError({ message }: { message: string }) {
    return (
        <div className="flex flex-col items-center justify-center h-screen bg-background text-foreground">
            <h1 className="text-2xl font-bold text-destructive mb-4">Error</h1>
            <p className="mb-6">{message}</p>
            <Button asChild>
                <Link href="/rep/doctors">
                    <ArrowLeft className="mr-2 h-4 w-4"/>
                    Back to Doctors
                </Link>
            </Button>
        </div>
    )
}

export default function PDFViewerPage() {
  const searchParams = useSearchParams();
  const pdfUrl = searchParams.get('url');

  if (!pdfUrl) {
    return <PDFError message="No PDF URL was provided. The link is invalid."/>
  }

  try {
    // Validate the URL to prevent potential security issues
    const url = new URL(pdfUrl);
    // You could add more specific checks here, e.g., ensure it's a supabase URL
    if (!url.protocol.startsWith('http')) {
        throw new Error("Invalid URL protocol");
    }
  } catch(e) {
    return <PDFError message="The provided URL is not a valid web address."/>
  }

  return (
    <div className="fixed inset-0 bg-background z-50">
      <div className="absolute top-2 left-2 z-10">
        <Button asChild variant="secondary">
          <Link href="/rep/doctors">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Link>
        </Button>
      </div>
      <iframe
        src={pdfUrl}
        className="w-full h-full border-none"
        title="Presentation Viewer"
        allow="fullscreen"
      />
    </div>
  );
}
