import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { CITIES } from '@/lib/cities';
import { List } from 'lucide-react';

export default function CitiesPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-headline text-3xl font-bold tracking-tight">
        Manage Cities
      </h1>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Cities List</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {CITIES.map((city) => (
              <li key={city} className="flex items-center gap-2">
                <List className="h-4 w-4 text-muted-foreground" />
                <span>{city}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
