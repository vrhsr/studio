import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function RequestsPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-headline text-3xl font-bold tracking-tight">
        Manage Requests
      </h1>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Update Requests</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Interface for approving/rejecting representative requests will be
            here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
