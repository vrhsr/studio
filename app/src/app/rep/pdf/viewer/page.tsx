
'use client';

import React, { Suspense, useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader, Expand, Minimize, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

// PDF.js - Use webpack entry point for compatibility
import * as pdfjsLib from "pdfjs-dist/webpack";

// Worker setup - Force version to prevent caching issues
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js?v=4.5.136';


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

function PDFViewer() {
  const searchParams = useSearchParams();
  const pdfUrlFromParams = searchParams.get('url');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPresenting, setIsPresenting] = useState(false);

  const renderPage = useCallback(async (pageNumber: number) => {
    if (!pdfDoc) return;
    try {
        const page = await pdfDoc.getPage(pageNumber);
        const scale = 2.0; // Render at a higher scale for clarity
        const viewport = page.getViewport({ scale }); 
        const canvas = canvasRef.current;
        const container = containerRef.current;

        if (canvas && container && context) {
            canvas.height = viewport.height;
            canvas.width = viewport.width;

            // Fit canvas to container while maintaining aspect ratio
            const hRatio = container.clientHeight / canvas.height;
            const wRatio = container.clientWidth / canvas.width;
            const finalRatio = Math.min(hRatio, wRatio);

            canvas.style.height = `${canvas.height * finalRatio}px`;
            canvas.style.width = `${canvas.width * finalRatio}px`;

            var context = canvas.getContext('2d');
            if (context) {
              await page.render({ canvasContext: context, viewport }).promise;
            }
        }
    } catch (e: any) {
        console.error("Error rendering page:", e);
        setError(`Failed to render page ${pageNumber}.`);
    }
  }, [pdfDoc]);
  
  const startPresentation = useCallback(() => {
    const elem = document.documentElement; // Use documentElement for better cross-browser fullscreen
    if (elem?.requestFullscreen) {
        elem.requestFullscreen().catch(err => {
            console.warn("Could not enter fullscreen automatically:", err.message);
        });
    }
  }, []);

  const exitPresentation = () => {
     if (document.fullscreenElement) {
        document.exitFullscreen();
     }
  }

  const goToPrevPage = useCallback(() => setCurrentPage(p => Math.max(1, p - 1)), []);
  const goToNextPage = useCallback(() => setCurrentPage(p => Math.min(totalPages, p + 1)), [totalPages]);
  
  // Handle click/touch navigation
  const handleTap = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
      const target = e.currentTarget as HTMLDivElement;
      const rect = target.getBoundingClientRect();
      const clickX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      
      if ((clickX - rect.left) / rect.width > 0.5) {
          goToNextPage();
      } else {
          goToPrevPage();
      }
  };


  useEffect(() => {
    if (!pdfUrlFromParams) {
        setError("No PDF URL provided.");
        setIsLoading(false);
        return;
    }
    
    const actualPdfSrc = `/api/view-pdf?url=${encodeURIComponent(pdfUrlFromParams)}`;

    const loadingTask = pdfjsLib.getDocument({ url: actualPdfSrc, withCredentials: false });
    
    loadingTask.promise.then(
      (doc: pdfjsLib.PDFDocumentProxy) => {
        setPdfDoc(doc);
        setTotalPages(doc.numPages);
        setIsLoading(false);
      },
      (reason) => {
        console.error("PDF load error:", reason);
        setError("Failed to load the PDF file. Check the console for details. It might be corrupted or inaccessible.");
        setIsLoading(false);
      }
    );
  }, [pdfUrlFromParams]);


  useEffect(() => {
    if (pdfDoc) {
      renderPage(currentPage);
    }
  }, [pdfDoc, currentPage, renderPage]);

  // Fullscreen management and keyboard events
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "ArrowRight") goToNextPage();
        if (e.key === "ArrowLeft") goToPrevPage();
        if (e.key === "Escape") exitPresentation();
        if (e.key === "f") startPresentation();
    };
    
    const handleFullscreenChange = () => {
        setIsPresenting(!!document.fullscreenElement);
    };
    
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
        document.removeEventListener("keydown", handleKeyDown);
        document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [goToNextPage, goToPrevPage, startPresentation]);

  // Re-render on window resize to fit canvas
  useEffect(() => {
    const handleResize = () => {
        if(pdfDoc) renderPage(currentPage);
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [pdfDoc, currentPage, renderPage])


  if (isLoading) {
    return (
        <div className="flex h-screen w-full items-center justify-center bg-black">
            <Loader className="h-10 w-10 animate-spin text-primary" />
            <p className="ml-4 text-lg text-white/70">Loading Presentation...</p>
        </div>
    );
  }

  if (error) return <PDFError message={error}/>;

  return (
    <div ref={containerRef} className={cn("fixed inset-0 z-50 flex flex-col items-center justify-center bg-black", isPresenting && "cursor-none")}>
        
        {/* Main Canvas and Navigation Overlay */}
        <div className="relative flex-grow flex items-center justify-center w-full h-full max-h-screen" onClick={handleTap}>
            <canvas ref={canvasRef} className="max-w-full max-h-full object-contain" />
        </div>

        {/* Controls - always visible but subtle */}
        <div className={cn("absolute bottom-0 left-0 right-0 z-10 flex items-center justify-between p-4 transition-opacity", !isPresenting && "opacity-50 hover:opacity-100")}>
            <Button asChild variant="secondary" size="sm">
                <Link href="/rep/doctors">
                    <ArrowLeft className="mr-2 h-4 w-4"/> Back
                </Link>
            </Button>
            
            <div className="flex items-center gap-4 rounded-full bg-black/50 p-2 shadow-lg backdrop-blur-sm border border-white/20 text-white">
                <Button variant="ghost" size="icon" onClick={goToPrevPage} disabled={currentPage <= 1} className="text-white hover:bg-white/20 hover:text-white">
                    <ChevronLeft className="h-6 w-6"/>
                </Button>
                <span className="text-sm font-medium tabular-nums">
                    {currentPage} / {totalPages}
                </span>
                <Button variant="ghost" size="icon" onClick={goToNextPage} disabled={currentPage >= totalPages} className="text-white hover:bg-white/20 hover:text-white">
                    <ChevronRight className="h-6 w-6"/>
                </Button>
            </div>

            <Button variant="secondary" size="sm" onClick={isPresenting ? exitPresentation : startPresentation}>
                {isPresenting ? <Minimize className="mr-2 h-4 w-4"/> : <Expand className="mr-2 h-4 w-4"/>}
                {isPresenting ? 'Exit' : 'Fullscreen'}
            </Button>
        </div>
    </div>
  );
}


export default function PDFViewerPage() {
    return (
        <Suspense fallback={<div className="flex h-screen w-full items-center justify-center bg-black"><Loader className="h-10 w-10 animate-spin text-primary" /></div>}>
            <PDFViewer />
        </Suspense>
    )
}
