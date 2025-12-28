import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function SlidesPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-headline text-3xl font-bold tracking-tight">
        Manage Slides
      </h1>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Slides Library</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Management interface for slides will be here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
