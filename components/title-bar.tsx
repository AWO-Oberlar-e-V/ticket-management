"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { authClient } from "@/lib/auth-client";

export function TitleBar({
  userName,
  isTest,
}: {
  userName: string;
  isTest: boolean;
}) {
  const router = useRouter();

  const signOut = async () => {
    await authClient.signOut();
    router.replace("/sign-in");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b bg-white px-4">
      <div className="flex min-w-0 items-center gap-3">
        <SidebarTrigger className="-ml-1" />
        <h1 className="truncate text-lg font-semibold leading-none">
          Ticketsystem der AWO Oberlar
        </h1>
        {isTest && (
          <Badge className="h-5 translate-y-px bg-red-600 px-2 text-xs font-bold leading-none text-white hover:bg-red-600">
            TEST
          </Badge>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="truncate text-sm text-muted-foreground">
          {userName}
        </span>
        <Button variant="outline" size="sm" onClick={signOut}>
          <LogOut />
          Abmelden
        </Button>
      </div>
    </header>
  );
}
