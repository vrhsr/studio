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
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

// Mock Data based on the provided requirements
const stats = [
  {
    title: 'Total Reps',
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
    title: 'Active Cities',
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
        updated: 12,
        pending: 2,
        error: 0
    },
    {
        city: 'DHARMAPURI',
        updated: 7,
        pending: 0,
        error: 1
    },
    {
        city: 'SALEM',
        updated: 15,
        pending: 0,
        error: 0
    },
    {
        city: 'KALLAKURICHI',
        updated: 6,
        pending: 3,
        error: 0
    },
]

const chartConfig = {
  updated: {
    label: 'Updated',
    color: 'hsl(var(--primary))',
  },
  pending: {
    label: 'Pending',
    color: 'hsl(var(--secondary))',
  },
  error: {
    label: 'Error',
    color: 'hsl(var(--destructive))',
  },
};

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
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
            <h1 className="font-headline text-3xl font-bold tracking-tight">
            Dashboard
            </h1>
            <p className="text-muted-foreground">An overview of the system status.</p>
        </div>
        <div className="flex flex-col gap-2 md:flex-row">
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
        <Card className="lg:col-span-2">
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
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="font-headline">Presentation Status by City</CardTitle>
            <CardDescription>Generated PPT status for all doctors.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
              <BarChart accessibilityLayer data={doctorStatusByCity}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="city"
                  tickLine={false}
                  tickMargin={10}
                  axisLine={false}
                  tickFormatter={(value) => value.substring(0, 3)}
                />
                <YAxis />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="updated" stackId="a" fill="var(--color-updated)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pending" stackId="a" fill="var(--color-pending)" />
                <Bar dataKey="error" stackId="a" fill="var(--color-error)" />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
