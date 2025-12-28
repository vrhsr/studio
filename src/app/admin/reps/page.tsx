import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function RepsPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-headline text-3xl font-bold tracking-tight">
        Manage Representatives
      </h1>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Representatives List</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Management interface for representatives will be here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
