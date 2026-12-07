"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { SellSideContext } from "./sell-side-context";
import SellTicketForm from "./sell-ticket-form";

type Event = {
  id: string;
  bus: boolean;
  ticketTypes: Array<{
    id: string;
    name: string;
    price: number;
    category: string;
    order?: number;
  }>;
  remainingCapacity: number;
};

export function SellTicketDialog({
  children,
  event,
  defaultOpen = false,
}: {
  children: React.ReactNode;
  event: Event;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [customerOpen, setCustomerOpen] = useState(false);

  return (
    <SellSideContext.Provider value={{ enabled: true, setCustomerOpen }}>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{children}</DialogTrigger>
        <DialogContent
          className={cn(
            "sm:max-w-md",
            customerOpen && "sm:!translate-x-[calc(-50%_-_14.5rem)]",
          )}
        >
          <DialogHeader>
            <DialogTitle>Ticket verkaufen</DialogTitle>
          </DialogHeader>
          <SellTicketForm event={event} onSuccessAction={setOpen} />
        </DialogContent>
      </Dialog>
    </SellSideContext.Provider>
  );
}
