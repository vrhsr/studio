import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function PresentationsPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-headline text-3xl font-bold tracking-tight">
        Manage Presentations
      </h1>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Presentations Library</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            A control panel for all output files. This area will be used for diagnosis, filtering, re-generation, and downloading of all presentations.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
