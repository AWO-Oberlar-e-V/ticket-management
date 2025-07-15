"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { ClerkLoading, SignedIn, UserButton, useUser } from "@clerk/nextjs";
import { Calendar, Users } from "lucide-react";
import Link from "next/link";
import { Skeleton } from "./ui/skeleton";

const sidebarItems = [
  {
    name: "Kunden",
    href: "/",
    icon: <Users className="size-4" />,
  },
  {
    name: "Veranstaltungen",
    href: "/events",
    icon: <Calendar className="size-4" />,
  },
];

export function AppSidebar() {
  const user = useUser();
  return (
    <Sidebar>
      <SidebarHeader />
      <SidebarContent>
        <ClerkLoading>
          <div className="flex gap-2 items-center mx-2">
            <Skeleton className="h-7 w-7 rounded-full" />
            <Skeleton className="h-7 w-[120px]" />
          </div>
        </ClerkLoading>
        <SignedIn>
          <div className="ml-2 flex gap-2 items-center font-semibold">
            <UserButton />
            <p>Hallo, {user.user?.firstName}!</p>
          </div>
        </SignedIn>
        {sidebarItems.map((item, index) => (
          <SidebarMenuItem key={index}>
            <Link href={item.href} className="flex items-center gap-1 ml-2">
              {item.icon}
              {item.name}
            </Link>
          </SidebarMenuItem>
        ))}
      </SidebarContent>
      <SidebarFooter />
    </Sidebar>
  );
}
