import { Plus } from "lucide-react";

import { CustomerForm } from "@/components/customer/create-customer-form";
import { CustomerDialog } from "@/components/customer/customer-dialog";
import { CustomersTable } from "@/components/customer/customers-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCustomers } from "@/lib/actions/customers";
import { isAdmin } from "@/lib/auth";

export default async function CustomersPage() {
  let customers: Awaited<ReturnType<typeof getCustomers>>;
  let admin: boolean;
  try {
    [customers, admin] = await Promise.all([getCustomers(), isAdmin()]);
  } catch (error) {
    // Log error and show fallback UI or re-throw for error boundary
    console.error("Fehler beim Laden der Kunden:", error);
    customers = [];
    admin = false;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Kunden</h1>
          <p className="text-muted-foreground">Verwalten Sie Ihre Kundendaten</p>
        </div>
        <CustomerDialog icon={<Plus />} title="Neuen Kunden erstellen">
          <CustomerForm />
        </CustomerDialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Kundenliste</CardTitle>
          <CardDescription>Eine Übersicht aller registrierten Kunden</CardDescription>
        </CardHeader>
        <CardContent>
          <CustomersTable data={customers} isAdmin={admin} />
        </CardContent>
      </Card>
    </div>
  );
}
