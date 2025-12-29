'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Users,
  HeartPulse,
  Mail,
  Building,
  FileText,
  AlertCircle,
  PlusCircle,
  UploadCloud,
  CheckCircle2,
  Clock,
  ArrowRight,
} from 'lucide-react';
import Link from 'next/link';
import { AddRepDialog } from '@/app/admin/reps/AddRepDialog';
import React from 'react';
import { AddDoctorDialog } from '../doctors/AddDoctorDialog';

// Mock Data based on the provided requirements
const stats = [
  {
    title: 'Total Representatives',
    value: '48',
    icon: Users,
  },
  {
    title: 'Total Doctors',
    value: '752',
    icon: HeartPulse,
  },
  {
    title: 'PPTs Generated Today',
    value: '128',
    icon: FileText,
  },
  {
    title: 'Pending Requests',
    value: '12',
    icon: Mail,
    variant: 'destructive',
  },
  {
    title: 'Cities Active',
    value: '4',
    icon: Building,
  },
  {
    title: 'Errors in 24h',
    value: '1',
    icon: AlertCircle,
    variant: 'destructive',
  },
];

const recentActivity = [
    {
        by: 'Admin',
        action: 'Generated PPT for Dr. Senthil - Salem',
        time: '2m ago'
    },
    {
        by: 'Rep: Ravi',
        action: 'Requested slide change for Dr. Kumar',
        time: '15m ago'
    },
    {
        by: 'System',
        action: 'Auto-regenerated PPT for a Dharmapuri doctor',
        time: '45m ago'
    },
    {
        by: 'Admin',
        action: 'Added new slide template #27',
        time: '1h ago'
    }
]

const doctorStatusByCity = [
    {
        city: 'HOSUR',
        total: 12,
        updated: 10,
        review: 2,
        error: 0
    },
    {
        city: 'DHARMAPURI',
        total: 8,
        updated: 7,
        review: 0,
        error: 1
    },
    {
        city: 'SALEM',
        total: 15,
        updated: 15,
        review: 0,
        error: 0
    },
    {
        city: 'KALLAKURICHI',
        total: 9,
        updated: 6,
        review: 3,
        error: 0
    },
]

export default function AdminDashboardPage() {
  const handleRepAdded = () => {
    // Here you would typically re-fetch data or update state
    console.log("A new representative has been added from the dashboard.");
  };

  const handleDoctorAdded = () => {
    // Here you would typically re-fetch data or update state
    console.log("A new doctor has been added from the dashboard.");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Dashboard
        </h1>
        <div className="flex gap-2">
            <AddDoctorDialog onDoctorAdded={handleDoctorAdded} triggerButton={
              <Button variant="outline"><PlusCircle className="mr-2 h-4 w-4" /> Add Doctor</Button>
            } />
            <AddRepDialog onRepAdded={handleRepAdded} triggerButton={
              <Button><Users className="mr-2 h-4 w-4" /> Add Rep</Button>
            } />
            <Button asChild>
              <Link href="/admin/slides">
                <UploadCloud className="mr-2 h-4 w-4" /> Upload Slide
              </Link>
            </Button>
        </div>
      </div>
      
      {/* System Status Summary */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Recent Activity Log */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="font-headline">Recent Activity</CardTitle>
            <CardDescription>An audit trail of recent system events.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
                <TableBody>
                    {recentActivity.map((activity, index) => (
                        <TableRow key={index}>
                            <TableCell>
                                <div className="font-medium">{activity.action}</div>
                                <div className="text-sm text-muted-foreground">{activity.by}</div>
                            </TableCell>
                            <TableCell className="text-right text-muted-foreground">{activity.time}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
          </CardContent>
        </Card>
        
        {/* Doctor Overview Widget */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-headline">Doctor Status</CardTitle>
            <CardDescription>PPT generation status by city.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
              {doctorStatusByCity.map(city => (
                  <div key={city.city}>
                      <div className="mb-2 flex items-center justify-between">
                         <h4 className="font-medium">{city.city} <span className="text-sm text-muted-foreground">({city.total} doctors)</span></h4>
                         <Button variant="ghost" size="sm" asChild>
                            <Link href={`/admin/doctors?city=${city.city}`}>View <ArrowRight className="ml-2 h-4 w-4" /></Link>
                         </Button>
                      </div>
                      <div className="flex space-x-2">
                          <Badge variant="default" className="flex-1 justify-center"><CheckCircle2 className="mr-1.5 h-3 w-3" /> {city.updated} Updated</Badge>
                          {city.review > 0 && <Badge variant="secondary" className="flex-1 justify-center"><Clock className="mr-1.5 h-3 w-3" /> {city.review} Review</Badge>}
                          {city.error > 0 && <Badge variant="destructive" className="flex-1 justify-center"><AlertCircle className="mr-1.5 h-3 w-3" /> {city.error} Error</Badge>}
                      </div>
                  </div>
              ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
