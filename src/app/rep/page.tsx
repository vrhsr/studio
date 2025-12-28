import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Download, Edit } from 'lucide-react';

const doctors = [
  { name: 'Dr. Kumar', status: 'ready' },
  { name: 'Dr. Rajesh', status: 'pending' },
  { name: 'Dr. Anjali', status: 'ready' },
  { name: 'Dr. Verma', status: 'change_requested' },
];

export default function RepDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Your Doctors
        </h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {doctors.map((doctor) => (
          <Card key={doctor.name} className="flex flex-col">
            <CardHeader>
              <CardTitle>{doctor.name}</CardTitle>
            </CardHeader>
            <CardContent className="flex-grow">
              {doctor.status === 'ready' && (
                <p className="text-sm text-green-600">PPT Ready for Download</p>
              )}
              {doctor.status === 'pending' && (
                <p className="text-sm text-yellow-600">
                  PPT generation in progress...
                </p>
              )}
              {doctor.status === 'change_requested' && (
                <p className="text-sm text-blue-600">Update requested</p>
              )}
            </CardContent>
            <CardFooter className="flex gap-2">
              <Button className="w-full" disabled={doctor.status !== 'ready'}>
                <Download className="mr-2 h-4 w-4" />
                Download PPT
              </Button>
              <Button variant="outline" size="icon">
                <Edit className="h-4 w-4" />
                <span className="sr-only">Request Change</span>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
