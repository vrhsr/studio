import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function DoctorsPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-headline text-3xl font-bold tracking-tight">
        Manage Doctors
      </h1>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Doctors List</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Management interface for doctors will be here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
