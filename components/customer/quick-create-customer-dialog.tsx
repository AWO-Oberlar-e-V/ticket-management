"use client";

import { Plus } from "lucide-react";
import { useContext, useState } from "react";
import { SellSideContext } from "@/components/event/sell-side-context";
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
  const { enabled, setCustomerOpen } = useContext(SellSideContext);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    setCustomerOpen(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Plus className="mr-1 h-4 w-4" />
          Neuer Kunde
        </Button>
      </DialogTrigger>
      <CustomerForm
        onSuccessAction={handleOpenChange}
        onCreated={onCustomerCreated}
        className={
          enabled
            ? "max-sm:!left-0 max-sm:!top-0 max-sm:!h-dvh max-sm:!w-full max-sm:!max-w-none max-sm:!translate-x-0 max-sm:!translate-y-0 max-sm:!rounded-none sm:max-w-md sm:!translate-x-[calc(-50%_+_14.5rem)]"
            : undefined
        }
      />
    </Dialog>
  );
}
