'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarTrigger,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarFooter,
} from '@/components/ui/sidebar';
import {
  LayoutDashboard,
  Users,
  HeartPulse,
  Presentation,
  LogOut,
  Stethoscope,
  Building,
  GalleryThumbnails,
  Loader,
  ShieldCheck,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { useUser, useAuth } from '@/firebase';
import { useEffect } from 'react';

const navItems = [
  { href: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/admin/users', icon: ShieldCheck, label: 'Users & Roles' },
  { href: '/admin/reps', icon: Users, label: 'Representatives' },
  { href: '/admin/doctors', icon: HeartPulse, label: 'Doctors' },
  { href: '/admin/slides', icon: GalleryThumbnails, label: 'Slides Library' },
  { href: '/admin/presentations', icon: Presentation, label: 'Presentations' },
  { href: '/admin/cities', icon: Building, label: 'Cities' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuth();
  const { user, role, isUserLoading } = useUser();
  const adminAvatar = PlaceHolderImages.find((img) => img.id === 'admin-avatar');

  // useEffect(() => {
  //   if (!isUserLoading && (!user || role !== 'admin')) {
  //     router.push('/admin-login');
  //   }
  // }, [user, role, isUserLoading, router]);

  // if (isUserLoading || !user) { // || role !== 'admin') {
  //   return (
  //     <div className="flex h-screen items-center justify-center">
  //       <Loader className="h-12 w-12 animate-spin text-primary" />
  //     </div>
  //   );
  // }
  
  const handleLogout = () => {
    if (auth) {
      auth.signOut();
    }
    router.push('/');
  };

  if (isUserLoading || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Stethoscope className="h-6 w-6 text-primary" />
            </div>
            <h1 className="font-headline text-xl font-bold">SPICASG</h1>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.label}>
                <Link href={item.href}>
                  <SidebarMenuButton isActive={pathname.startsWith(item.href)}>
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarImage
                src={adminAvatar?.imageUrl}
                data-ai-hint={adminAvatar?.imageHint}
              />
              <AvatarFallback>AD</AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <span className="text-sm font-semibold">{user.displayName || 'Admin User'}</span>
              <span className="text-xs text-muted-foreground">
                {user.email}
              </span>
            </div>
            <Button variant="ghost" size="icon" className="ml-auto" onClick={handleLogout}>
              <LogOut />
            </Button>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-sm lg:px-6">
          <SidebarTrigger className="md:hidden" />
          <h2 className="font-headline text-lg font-semibold">
            {navItems.find((item) => pathname.startsWith(item.href))?.label ||
              'Admin Portal'}
          </h2>
        </header>
        <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
