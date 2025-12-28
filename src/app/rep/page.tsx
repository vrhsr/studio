'use client';

import React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  HeartPulse,
  Mail,
  Download,
  Bell,
  ArrowRight,
} from 'lucide-react';
import Link from 'next/link';

const dashboardItems = [
  {
    title: 'Doctors',
    description: 'View presentations for your doctors',
    count: '23',
    icon: HeartPulse,
    href: '/rep/doctors',
    color: 'text-primary',
  },
  {
    title: 'Pending Requests',
    description: 'Track updates you have requested',
    count: '2',
    icon: Mail,
    href: '/rep/requests',
    color: 'text-yellow-500',
  },
  {
    title: 'Offline Files',
    description: 'Access downloaded presentations',
    count: '9',
    icon: Download,
    href: '/rep/offline',
    color: 'text-green-500',
  },
  {
    title: 'New Updates',
    description: 'New PPTs are ready for download',
    count: '3',
    icon: Bell,
    href: '/rep/updates',
    color: 'text-accent',
  },
];

export default function RepDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Dashboard
        </h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {dashboardItems.map((item) => (
          <Card
            key={item.title}
            className="group flex flex-col transition-all hover:border-primary/50 hover:shadow-lg"
          >
            <Link href={item.href} className="flex h-full flex-col">
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle className="font-headline text-2xl">
                    {item.title}
                  </CardTitle>
                  <CardDescription>{item.description}</CardDescription>
                </div>
                <item.icon className={`h-8 w-8 ${item.color}`} />
              </CardHeader>
              <CardContent className="flex flex-grow items-end justify-between">
                <p className="text-4xl font-bold">{item.count}</p>
                <div className="flex items-center text-sm text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary">
                  View <ArrowRight className="ml-1 h-4 w-4" />
                </div>
              </CardContent>
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
