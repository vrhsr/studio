
'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download, CheckCircle, Loader } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface SaveOfflineButtonProps {
  pdfUrl?: string;
  onSaveSuccess: (pdfUrl: string) => void;
}

const CACHE_NAME = 'pdf-cache-v1';

export function SaveOfflineButton({ pdfUrl, onSaveSuccess }: SaveOfflineButtonProps) {
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const handleSaveOffline = async () => {
    if (!pdfUrl || !window.caches) {
        toast({ title: 'Error', description: 'Offline storage is not supported in this browser.', variant: 'destructive' });
        return;
    }
    setIsSaving(true);
    try {
        const cache = await caches.open(CACHE_NAME);
        const response = await fetch(pdfUrl);
        if (!response.ok) {
            throw new Error(`Failed to fetch PDF: ${response.statusText}`);
        }
        await cache.put(pdfUrl, response);
        onSaveSuccess(pdfUrl); // Notify parent component
        toast({ title: 'Saved for Offline', description: 'This presentation is now available without an internet connection.' });
    } catch(error: any) {
        console.error('Failed to cache PDF:', error);
        toast({ title: 'Save Failed', description: error.message || 'Could not save the file for offline use.', variant: 'destructive' });
    } finally {
        setIsSaving(false);
    }
  }

  return (
    <Button 
        variant="default" 
        size="sm" 
        onClick={handleSaveOffline}
        disabled={isSaving}
        className="w-36"
    >
        {isSaving ? (
            <Loader className="mr-2 h-4 w-4 animate-spin"/>
        ) : (
            <Download className="mr-2 h-4 w-4" />
        )}
      {isSaving ? 'Saving...' : 'Save Offline'}
    </Button>
  );
}
