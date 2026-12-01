"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { CustomerForm } from "./create-customer-form";

interface QuickCreateCustomerDialogProps {
  onCustomerCreated: (customerId: string) => void;
}

/**
 * Opens the customer form in a second window on top of the current one
 * (for example the ticket sale). After saving, the window closes and the new
 * customer is selected in the parent.
 */
export function QuickCreateCustomerDialog({
  onCustomerCreated,
}: QuickCreateCustomerDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Plus className="mr-1 h-4 w-4" />
          Neuer Kunde
        </Button>
      </DialogTrigger>
      <CustomerForm onSuccessAction={setOpen} onCreated={onCustomerCreated} />
    </Dialog>
  );
}
