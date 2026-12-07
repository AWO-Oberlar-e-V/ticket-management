import { AppSidebar } from "@/components/app-sidebar";
import { TitleBar } from "@/components/title-bar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { getSession } from "@/lib/auth";
import { isManager } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  // proxy.ts already redirects anonymous visitors; this only decides what the
  // page shows. Server actions check admin rights themselves.
  const session = await getSession();
  const isAdmin = isManager(session?.user.role);
  const userName =
    session?.user.name?.trim() ||
    session?.user.username ||
    session?.user.email ||
    "";
  // Set only on the test system (see .env.dev.example).
  const isTest = process.env.APP_ENVIRONMENT === "test";

  return (
    <SidebarProvider defaultOpen={false}>
      <AppSidebar isAdmin={isAdmin} />
      <SidebarInset className="min-w-0">
        <TitleBar userName={userName} isTest={isTest} />
        <div className="flex flex-1 flex-col gap-4 p-4">
          {children}
          <Toaster />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
