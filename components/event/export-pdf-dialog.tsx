"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import type { payment_method, payment_status } from "@/lib/generated/prisma";
import { type ExportSections, exportEventToPDF } from "@/lib/pdf/event-export";

type TicketType = {
  id: string;
  name: string;
  price: number;
  eventId: string;
  order: number;
};

type Ticket = {
  ticketNumber: number | null;
  id: string;
  quantity: number;
  totalPrice: number;
  status: string;
  paymentStatus: payment_status;
  paymentMethod: payment_method | null;
  purchaseDate: Date;
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    isMember: boolean;
    emergencyContact: string;
    mobilityAid: string;
  };
  ticketType: {
    id: string;
    name: string;
    price: number;
  };
};

type RefundedTicket = {
  ticketNumber: number | null;
  id: string;
  totalPrice: number;
  status: string;
  paymentMethod: payment_method | null;
  refundDate: Date;
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    isMember: boolean;
  };
  ticketType: {
    id: string;
    name: string;
    price: number;
  };
};

type WaitingListEntry = {
  id: string;
  status: string;
  notifiedAt: Date | null;
  createdAt: Date;
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    isMember: boolean;
  };
  waitingListTicketTypes: Array<{
    id: string;
    requestedTickets: number;
    ticketType: {
      id: string;
      name: string;
      price: number;
    };
  }>;
};

type EventData = {
  id: string;
  title: string;
  description: string;
  date: Date;
  time: string;
  location: string;
  maxTickets: number;
  bus: boolean;
  soldTicketsCount: number;
  remainingCapacity: number;
  ticketTypes: TicketType[];
  tickets: Ticket[];
  waitingLists: WaitingListEntry[];
  refundedTickets: RefundedTicket[];
};

const sectionLabels: Record<keyof ExportSections, string> = {
  eventDetails: "Veranstaltungsdetails",
  ticketTypes: "Tickettypen",
  soldTickets: "Verkaufte Tickets",
  waitingList: "Warteliste",
  refunds: "Rückerstattungen",
};

export function ExportPdfDialog({ event }: { event: EventData }) {
  const [open, setOpen] = useState(false);
  const [sections, setSections] = useState<ExportSections>({
    eventDetails: true,
    ticketTypes: true,
    soldTickets: true,
    waitingList: true,
    refunds: true,
  });

  const handleToggleSection = (section: keyof ExportSections) => {
    setSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleExport = () => {
    exportEventToPDF(event, sections);
    setOpen(false);
  };

  const hasAnySelected = Object.values(sections).some(Boolean);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Download className="h-4 w-4 mr-1" />
          Export PDF
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>PDF Export</DialogTitle>
          <DialogDescription>Wählen Sie die Bereiche aus, die in der PDF enthalten sein sollen.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {(Object.keys(sectionLabels) as Array<keyof ExportSections>).map((section) => (
            <div key={section} className="flex items-center space-x-3">
              <Checkbox id={section} checked={sections[section]} onCheckedChange={() => handleToggleSection(section)} />
              <Label htmlFor={section} className="cursor-pointer">
                {sectionLabels[section]}
              </Label>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Abbrechen
          </Button>
          <Button onClick={handleExport} disabled={!hasAnySelected}>
            <Download className="h-4 w-4 mr-1" />
            Exportieren
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
