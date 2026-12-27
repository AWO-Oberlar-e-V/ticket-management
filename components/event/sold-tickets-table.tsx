"use client";

import {
  type ColumnDef,
  type ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  ArrowUpDown,
  BanknoteArrowUp,
  Printer,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Trash2,
  Undo2,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog";
import { CompleteBatchRefundDialog } from "@/components/event/complete-batch-refund-dialog";
import { PrintTicketsDialog } from "@/components/event/print-tickets-dialog";
import { CompleteRefundDialog } from "@/components/event/complete-refund-dialog";
import EditSoldTicketForm from "@/components/event/edit-sold-ticket-form";
import { MarkAsPaidDialog } from "@/components/event/mark-as-paid-dialog";
import { PaymentBadge } from "@/components/ticket/payment-badge";
import { TicketDetailsDialog } from "@/components/ticket/ticket-details-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  cancelTicketReturns,
  deleteTicketAction,
  deleteTicketsAction,
  markTicketAsUnpaid,
  markTicketForReturn,
  markTicketsAsUnpaid,
  markTicketsForReturn,
} from "@/lib/actions/tickets";
import type { payment_method, payment_status } from "@/lib/generated/prisma";
import { formatNumberRanges } from "@/lib/number-ranges";

/** Above this many customers the table scrolls instead of growing the page. */
const SCROLL_FROM_ROWS = 10;

type TicketType = {
  id: string;
  name: string;
  price: number;
};

type Ticket = {
  id: string;
  ticketNumber: number | null;
  quantity: number;
  totalPrice: number;
  status: string;
  paymentStatus: payment_status;
  paymentMethod: payment_method | null;
  paidAt: Date | null;
  paidBy: string | null;
  purchaseDate: Date;
  notes: string | null;
  soldBy: string | null;
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    isMember: boolean;
  };
  ticketType: {
    id: string;
    name: string;
    price: number;
  };
};

type TicketWithNumber = Ticket & {
  ticketNumber: number;
};

/** All tickets of one customer for this event, shown as one row. */
type CustomerGroup = {
  customerId: string;
  customer: Ticket["customer"];
  tickets: TicketWithNumber[];
  quantity: number;
  totalPrice: number;
  firstTicketNumber: number;
  firstPurchase: number;
};

type WaitingListEntry = {
  id: string;
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    isMember: boolean;
  };
  waitingListTicketTypes: Array<{
    requestedTickets: number;
    ticketType: {
      id: string;
      name: string;
      price: number;
    };
  }>;
};

/** Everything the columns need to show selection and expansion. */
type ColumnContext = {
  eventId: string;
  waitingList: WaitingListEntry[];
  isAdmin: boolean;
  expandedIds: Set<string>;
  toggleExpanded: (id: string) => void;
  selectedIds: Set<string>;
  toggleTickets: (ids: string[], on: boolean) => void;
  allTicketIds: string[];
};

function groupByCustomer(tickets: TicketWithNumber[]): CustomerGroup[] {
  const groups = new Map<string, CustomerGroup>();
  for (const ticket of tickets) {
    const existing = groups.get(ticket.customer.id);
    if (existing) {
      existing.tickets.push(ticket);
      existing.quantity += ticket.quantity;
      existing.totalPrice += ticket.totalPrice;
      existing.firstPurchase = Math.min(
        existing.firstPurchase,
        new Date(ticket.purchaseDate).getTime(),
      );
    } else {
      groups.set(ticket.customer.id, {
        customerId: ticket.customer.id,
        customer: ticket.customer,
        tickets: [ticket],
        quantity: ticket.quantity,
        totalPrice: ticket.totalPrice,
        firstTicketNumber: ticket.ticketNumber,
        firstPurchase: new Date(ticket.purchaseDate).getTime(),
      });
    }
  }
  return [...groups.values()].sort(
    (a, b) => a.firstTicketNumber - b.firstTicketNumber,
  );
}

/** Checkbox state for a set of tickets: all, some or none selected. */
function selectionState(
  ids: string[],
  selectedIds: Set<string>,
): boolean | "indeterminate" {
  const count = ids.filter((id) => selectedIds.has(id)).length;
  if (count === 0) return false;
  if (count === ids.length) return true;
  return "indeterminate";
}

function TicketNumberCell({
  ticket,
  eventId,
  eventTitle,
  eventDate,
  isBusTour,
}: {
  ticket: TicketWithNumber;
  eventId: string;
  eventTitle: string;
  eventDate: Date;
  isBusTour: boolean;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="font-mono font-medium hover:underline"
      >
        #{ticket.ticketNumber}
      </button>
      <TicketDetailsDialog
        open={open}
        onOpenChange={setOpen}
        ticket={{
          ticketNumber: ticket.ticketNumber,
          status: ticket.status,
          paymentStatus: ticket.paymentStatus,
          paymentMethod: ticket.paymentMethod,
          paidAt: ticket.paidAt,
          paidBy: ticket.paidBy,
          quantity: ticket.quantity,
          totalPrice: ticket.totalPrice,
          purchaseDate: ticket.purchaseDate,
          notes: ticket.notes,
          soldBy: ticket.soldBy,
          customer: ticket.customer,
          ticketType: ticket.ticketType,
          event: {
            id: eventId,
            title: eventTitle,
            date: eventDate,
            bus: isBusTour,
          },
        }}
      />
    </>
  );
}

/** Actions for one ticket. */
function TicketActionsCell({
  ticket,
  eventId,
  waitingList,
  isAdmin,
  ticketTypes,
  isBusTour,
}: {
  ticket: TicketWithNumber;
  eventId: string;
  waitingList: WaitingListEntry[];
  isAdmin: boolean;
  ticketTypes: TicketType[];
  isBusTour: boolean;
}) {
  const [refundDialogOpen, setRefundDialogOpen] = React.useState(false);
  const [editDialogOpen, setEditDialogOpen] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [paidDialogOpen, setPaidDialogOpen] = React.useState(false);
  const [printOpen, setPrintOpen] = React.useState(false);
  const [isMarking, setIsMarking] = React.useState(false);
  const [isResettingPayment, setIsResettingPayment] = React.useState(false);

  const handleMarkAsUnpaid = async () => {
    setIsResettingPayment(true);
    const result = await markTicketAsUnpaid(ticket.id, eventId);
    if (result.success) {
      toast.success("Ticket wieder als reserviert markiert");
    } else {
      toast.error(result.error || "Fehler beim Zurücksetzen der Zahlung");
    }
    setIsResettingPayment(false);
  };

  const handleCancelReturn = async () => {
    const result = await cancelTicketReturns([ticket.id], eventId);
    if (result.success) {
      toast.success("Rückgabe abgebrochen");
    } else {
      toast.error(result.error || "Fehler beim Abbrechen der Rückgabe");
    }
  };

  const handleMarkForReturn = async () => {
    setIsMarking(true);
    const result = await markTicketForReturn(ticket.id, eventId);
    if (result.success) {
      toast.success("Ticket als Rückgabe markiert");
    } else {
      toast.error(result.error || "Fehler beim Markieren des Tickets");
    }
    setIsMarking(false);
  };

  const handleDelete = async () => {
    const result = await deleteTicketAction(ticket.id, eventId);
    if (result.success) {
      toast.success("Ticket gelöscht");
    } else {
      toast.error(result.error || "Fehler beim Löschen des Tickets");
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Menü öffnen</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Aktionen für dieses Ticket</DropdownMenuLabel>
          <DropdownMenuItem
            onClick={() => navigator.clipboard.writeText(ticket.id)}
          >
            ID kopieren
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setEditDialogOpen(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Bearbeiten
          </DropdownMenuItem>
          {ticket.paymentStatus === "PAID" && ticket.status === "active" && (
            <DropdownMenuItem onClick={() => setPrintOpen(true)}>
              <Printer className="mr-2 h-4 w-4" />
              Ticket drucken
            </DropdownMenuItem>
          )}
          {ticket.paymentStatus === "RESERVED" ? (
            <DropdownMenuItem onClick={() => setPaidDialogOpen(true)}>
              <BanknoteArrowUp className="mr-2 h-4 w-4" />
              Als bezahlt markieren
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              onClick={handleMarkAsUnpaid}
              disabled={isResettingPayment}
            >
              <Undo2 className="mr-2 h-4 w-4" />
              Als reserviert zurücksetzen
            </DropdownMenuItem>
          )}
          {ticket.status === "active" && (
            <DropdownMenuItem
              onClick={handleMarkForReturn}
              disabled={isMarking}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Rückgabe markieren
            </DropdownMenuItem>
          )}
          {ticket.status === "rückgabe" && (
            <DropdownMenuItem onClick={handleCancelReturn}>
              <Undo2 className="mr-2 h-4 w-4" />
              Rückgabe abbrechen
            </DropdownMenuItem>
          )}
          {ticket.status === "rückgabe" && (
            <DropdownMenuItem onClick={() => setRefundDialogOpen(true)}>
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Rückerstattung abschließen
            </DropdownMenuItem>
          )}
          {isAdmin && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setDeleteDialogOpen(true)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Löschen
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <EditSoldTicketForm
            ticket={{
              id: ticket.id,
              eventId,
              customerId: ticket.customer.id,
              ticketTypeId: ticket.ticketType.id,
              totalPrice: ticket.totalPrice,
              isBusTour,
              notes: ticket.notes,
            }}
            ticketTypes={ticketTypes}
            onSuccessAction={setEditDialogOpen}
          />
        </DialogContent>
      </Dialog>

      <MarkAsPaidDialog
        open={paidDialogOpen}
        onOpenChange={setPaidDialogOpen}
        ticketIds={[ticket.id]}
        eventId={eventId}
      />

      <PrintTicketsDialog
        open={printOpen}
        onOpenChange={setPrintOpen}
        ticketIds={[ticket.id]}
      />

      {ticket.status === "rückgabe" && (
        <CompleteRefundDialog
          open={refundDialogOpen}
          onOpenChange={setRefundDialogOpen}
          ticket={ticket}
          eventId={eventId}
          waitingList={waitingList}
        />
      )}

      <DeleteConfirmationDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Ticket löschen"
        description="Möchten Sie dieses Ticket wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden."
      />
    </>
  );
}

/** Actions for all tickets of one customer. Each one applies to every ticket it can. */
function GroupActionsCell({
  group,
  eventId,
  waitingList,
  isAdmin,
}: {
  group: CustomerGroup;
  eventId: string;
  waitingList: WaitingListEntry[];
  isAdmin: boolean;
}) {
  const [paidOpen, setPaidOpen] = React.useState(false);
  const [refundOpen, setRefundOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [printOpen, setPrintOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const unpaid = group.tickets.filter((t) => t.paymentStatus === "RESERVED");
  const paid = group.tickets.filter((t) => t.paymentStatus === "PAID");
  const active = group.tickets.filter((t) => t.status === "active");
  const returns = group.tickets.filter((t) => t.status === "rückgabe");
  const printable = group.tickets.filter(
    (t) => t.paymentStatus === "PAID" && t.status === "active",
  );
  const allIds = group.tickets.map((t) => t.id);

  const run = async (
    action: () => Promise<{ success: boolean; error?: string }>,
    successMessage: string,
  ) => {
    setBusy(true);
    const result = await action();
    if (result.success) {
      toast.success(successMessage);
    } else {
      toast.error(result.error || "Die Aktion ist fehlgeschlagen");
    }
    setBusy(false);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Menü öffnen</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>
            Aktionen für alle {group.tickets.length} Tickets
          </DropdownMenuLabel>
          {printable.length > 0 && (
            <DropdownMenuItem onClick={() => setPrintOpen(true)}>
              <Printer className="mr-2 h-4 w-4" />
              Tickets drucken ({printable.length})
            </DropdownMenuItem>
          )}
          {unpaid.length > 0 && (
            <DropdownMenuItem onClick={() => setPaidOpen(true)}>
              <BanknoteArrowUp className="mr-2 h-4 w-4" />
              Als bezahlt markieren ({unpaid.length})
            </DropdownMenuItem>
          )}
          {paid.length > 0 && (
            <DropdownMenuItem
              disabled={busy}
              onClick={() =>
                run(
                  () =>
                    markTicketsAsUnpaid(
                      paid.map((t) => t.id),
                      eventId,
                    ),
                  "Zahlung zurückgesetzt",
                )
              }
            >
              <Undo2 className="mr-2 h-4 w-4" />
              Als reserviert zurücksetzen ({paid.length})
            </DropdownMenuItem>
          )}
          {active.length > 0 && (
            <DropdownMenuItem
              disabled={busy}
              onClick={() =>
                run(
                  () =>
                    markTicketsForReturn(
                      active.map((t) => t.id),
                      eventId,
                    ),
                  `${active.length} Ticket(s) als Rückgabe markiert`,
                )
              }
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Rückgabe markieren ({active.length})
            </DropdownMenuItem>
          )}
          {returns.length > 0 && (
            <DropdownMenuItem
              disabled={busy}
              onClick={() =>
                run(
                  () =>
                    cancelTicketReturns(
                      returns.map((t) => t.id),
                      eventId,
                    ),
                  "Rückgabe abgebrochen",
                )
              }
            >
              <Undo2 className="mr-2 h-4 w-4" />
              Rückgabe abbrechen ({returns.length})
            </DropdownMenuItem>
          )}
          {returns.length > 0 && (
            <DropdownMenuItem onClick={() => setRefundOpen(true)}>
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Rückerstattung abschließen ({returns.length})
            </DropdownMenuItem>
          )}
          {isAdmin && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setDeleteOpen(true)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Alle löschen ({allIds.length})
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <MarkAsPaidDialog
        open={paidOpen}
        onOpenChange={setPaidOpen}
        ticketIds={unpaid.map((t) => t.id)}
        eventId={eventId}
      />

      <PrintTicketsDialog
        open={printOpen}
        onOpenChange={setPrintOpen}
        ticketIds={printable.map((t) => t.id)}
      />

      {returns.length > 0 && (
        <CompleteBatchRefundDialog
          open={refundOpen}
          onOpenChange={setRefundOpen}
          tickets={returns}
          eventId={eventId}
          waitingList={waitingList}
        />
      )}

      <DeleteConfirmationDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onConfirm={() =>
          run(
            () => deleteTicketsAction(allIds, eventId),
            `${allIds.length} Ticket(s) gelöscht`,
          )
        }
        title="Tickets löschen"
        description={`Alle ${group.tickets.length} Tickets von ${group.customer.firstName} ${group.customer.lastName} werden gelöscht. Das lässt sich nicht rückgängig machen.`}
      />
    </>
  );
}

function StatusCell({ tickets }: { tickets: Ticket[] }) {
  const statuses = [...new Set(tickets.map((t) => t.status))];
  const label = (status: string) =>
    status === "active" ? "Aktiv" : status === "rückgabe" ? "Rückgabe" : status;
  const badgeClass = (status: string) =>
    status === "rückgabe"
      ? "bg-brand-yellow text-black hover:bg-brand-yellow"
      : status === "active"
        ? "bg-brand-blue text-white hover:bg-brand-blue"
        : undefined;
  const variant = (status: string) =>
    status === "active"
      ? "default"
      : status === "rückgabe"
        ? "secondary"
        : "destructive";

  if (statuses.length === 1) {
    const status = statuses[0];
    return (
      <Badge variant={variant(status)} className={badgeClass(status)}>
        {label(status)}
      </Badge>
    );
  }
  return (
    <div className="flex flex-wrap gap-1">
      {statuses.map((status) => (
        <Badge
          key={status}
          variant={variant(status)}
          className={badgeClass(status)}
        >
          {tickets.filter((t) => t.status === status).length} × {label(status)}
        </Badge>
      ))}
    </div>
  );
}

function PaymentCell({ tickets }: { tickets: Ticket[] }) {
  const paid = tickets.filter((t) => t.paymentStatus === "PAID");
  if (paid.length === 0)
    return <PaymentBadge paymentStatus="RESERVED" paymentMethod={null} />;
  if (paid.length === tickets.length) {
    const methods = new Set(paid.map((t) => t.paymentMethod));
    return (
      <PaymentBadge
        paymentStatus="PAID"
        paymentMethod={methods.size === 1 ? paid[0].paymentMethod : null}
      />
    );
  }
  return (
    <span className="text-sm">
      {paid.length} von {tickets.length} bezahlt
    </span>
  );
}

/** The individual tickets of an expanded customer row. No header: the row above has it. */
function TicketsOfCustomer({
  group,
  eventId,
  eventTitle,
  eventDate,
  waitingList,
  isBusTour,
  ticketTypes,
  isAdmin,
  selectedIds,
  toggleTickets,
}: {
  group: CustomerGroup;
  eventId: string;
  eventTitle: string;
  eventDate: Date;
  waitingList: WaitingListEntry[];
  isBusTour: boolean;
  ticketTypes: TicketType[];
  isAdmin: boolean;
  selectedIds: Set<string>;
  toggleTickets: (ids: string[], on: boolean) => void;
}) {
  return (
    <div className="px-4 py-3">
      <Table>
        <TableBody>
          {group.tickets.map((ticket) => (
            <TableRow key={ticket.id} className="hover:bg-transparent">
              <TableCell className="w-10">
                <Checkbox
                  checked={selectedIds.has(ticket.id)}
                  onCheckedChange={(value) =>
                    toggleTickets([ticket.id], !!value)
                  }
                  aria-label="Ticket auswählen"
                />
              </TableCell>
              <TableCell>
                <TicketNumberCell
                  ticket={ticket}
                  eventId={eventId}
                  eventTitle={eventTitle}
                  eventDate={eventDate}
                  isBusTour={isBusTour}
                />
              </TableCell>
              <TableCell>{ticket.ticketType.name}</TableCell>
              <TableCell className="tabular-nums">{ticket.quantity}</TableCell>
              <TableCell>{ticket.totalPrice.toFixed(2)}€</TableCell>
              <TableCell>
                {ticket.notes ? (
                  <span
                    className="block max-w-xs truncate"
                    title={ticket.notes}
                  >
                    {ticket.notes}
                  </span>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell>
                <StatusCell tickets={[ticket]} />
              </TableCell>
              <TableCell>
                <PaymentCell tickets={[ticket]} />
              </TableCell>
              <TableCell>
                <TicketActionsCell
                  ticket={ticket}
                  eventId={eventId}
                  waitingList={waitingList}
                  isAdmin={isAdmin}
                  ticketTypes={ticketTypes}
                  isBusTour={isBusTour}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

const createColumns = (
  ctx: ColumnContext,
  eventTitle: string,
  eventDate: Date,
  isBusTour: boolean,
): ColumnDef<CustomerGroup>[] => [
  {
    id: "select",
    header: () => (
      <Checkbox
        checked={selectionState(ctx.allTicketIds, ctx.selectedIds)}
        onCheckedChange={(value) =>
          ctx.toggleTickets(ctx.allTicketIds, !!value)
        }
        aria-label="Alle auswählen"
      />
    ),
    cell: ({ row }) => {
      const ids = row.original.tickets.map((t) => t.id);
      return (
        <Checkbox
          checked={selectionState(ids, ctx.selectedIds)}
          onCheckedChange={(value) => ctx.toggleTickets(ids, !!value)}
          aria-label="Alle Tickets des Kunden auswählen"
        />
      );
    },
    enableSorting: false,
    enableHiding: false,
  },
  {
    id: "ticketNumber",
    accessorFn: (group) => group.firstTicketNumber,
    header: "Ticket Nr.",
    cell: ({ row }) => {
      const isOpen = ctx.expandedIds.has(row.id);
      return (
        <div className="flex items-center gap-2">
          {row.original.tickets.length > 1 && (
            <button
              type="button"
              onClick={() => ctx.toggleExpanded(row.id)}
              aria-label={isOpen ? "Tickets zuklappen" : "Tickets aufklappen"}
              aria-expanded={isOpen}
              className="rounded p-0.5 hover:bg-muted"
            >
              {isOpen ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>
          )}
          <span className="whitespace-nowrap font-mono font-medium">
            {formatNumberRanges(
              row.original.tickets.map((t) => t.ticketNumber),
              "#",
            )}
          </span>
        </div>
      );
    },
  },
  {
    id: "customer",
    accessorFn: (group) =>
      `${group.customer.lastName} ${group.customer.firstName}`,
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Kunde
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const customer = row.original.customer;
      return (
        <Link
          href={`/kunden/${customer.id}`}
          className="font-medium hover:underline"
        >
          {customer.firstName} {customer.lastName}
        </Link>
      );
    },
    filterFn: (row, _columnId, filterValue: string) => {
      const customer = row.original.customer;
      const fullName =
        `${customer.firstName} ${customer.lastName}`.toLowerCase();
      return fullName.includes(filterValue.toLowerCase());
    },
  },
  {
    id: "ticketType",
    header: "Tickettyp",
    cell: ({ row }) => {
      const names = [
        ...new Set(row.original.tickets.map((t) => t.ticketType.name)),
      ];
      return <div>{names.join(", ")}</div>;
    },
  },
  {
    id: "quantity",
    accessorFn: (group) => group.quantity,
    header: "Anzahl",
    cell: ({ row }) => (
      <div className="tabular-nums">{row.original.quantity}</div>
    ),
  },
  {
    id: "totalPrice",
    accessorFn: (group) => group.totalPrice,
    header: "Gesamtpreis",
    cell: ({ row }) => <div>{row.original.totalPrice.toFixed(2)}€</div>,
  },
  {
    id: "purchaseDate",
    accessorFn: (group) => group.firstPurchase,
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Reservierungsdatum
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => (
      <div>
        {new Date(row.original.firstPurchase).toLocaleDateString("de-DE", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })}
      </div>
    ),
  },
  {
    id: "notes",
    header: "Bemerkungen",
    cell: ({ row }) => {
      const notes = row.original.tickets
        .map((t) => t.notes)
        .filter((n): n is string => Boolean(n));
      if (notes.length === 0)
        return <span className="text-muted-foreground">—</span>;
      const text = notes.join(" · ");
      return (
        <span className="block max-w-xs truncate" title={text}>
          {text}
        </span>
      );
    },
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => <StatusCell tickets={row.original.tickets} />,
  },
  {
    id: "paymentStatus",
    header: "Zahlung",
    cell: ({ row }) => <PaymentCell tickets={row.original.tickets} />,
  },
  {
    id: "actions",
    enableHiding: false,
    cell: ({ row }) => (
      <GroupActionsCell
        group={row.original}
        eventId={ctx.eventId}
        waitingList={ctx.waitingList}
        isAdmin={ctx.isAdmin}
      />
    ),
  },
];

export function SoldTicketsTable({
  tickets,
  eventId,
  eventTitle,
  eventDate,
  waitingList,
  isBusTour,
  ticketTypes,
  isAdmin,
}: {
  tickets: Ticket[];
  eventId: string;
  eventTitle: string;
  eventDate: Date;
  waitingList: WaitingListEntry[];
  isBusTour: boolean;
  ticketTypes: TicketType[];
  isAdmin: boolean;
}) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(new Set());
  const [batchRefundDialogOpen, setBatchRefundDialogOpen] =
    React.useState(false);
  const [batchPaidDialogOpen, setBatchPaidDialogOpen] = React.useState(false);
  const [batchDeleteOpen, setBatchDeleteOpen] = React.useState(false);
  const [batchPrintOpen, setBatchPrintOpen] = React.useState(false);

  const toggleExpanded = React.useCallback((id: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleTickets = React.useCallback((ids: string[], on: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }, []);

  const clearSelection = React.useCallback(() => setSelectedIds(new Set()), []);

  const ticketsWithNumbers = React.useMemo(() => {
    return tickets
      .map((ticket) => ({ ...ticket, ticketNumber: ticket.ticketNumber ?? 0 }))
      .sort((a, b) => a.ticketNumber - b.ticketNumber);
  }, [tickets]);

  const groups = React.useMemo(
    () => groupByCustomer(ticketsWithNumbers),
    [ticketsWithNumbers],
  );
  const allTicketIds = React.useMemo(
    () => ticketsWithNumbers.map((t) => t.id),
    [ticketsWithNumbers],
  );

  const columns = React.useMemo(
    () =>
      createColumns(
        {
          eventId,
          waitingList,
          isAdmin,
          expandedIds,
          toggleExpanded,
          selectedIds,
          toggleTickets,
          allTicketIds,
        },
        eventTitle,
        eventDate,
        isBusTour,
      ),
    [
      eventId,
      waitingList,
      isAdmin,
      expandedIds,
      toggleExpanded,
      selectedIds,
      toggleTickets,
      allTicketIds,
      eventTitle,
      eventDate,
      isBusTour,
    ],
  );

  const table = useReactTable({
    data: groups,
    columns,
    getRowId: (group) => group.customerId,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
    },
  });

  // Batch actions act on the individually selected tickets.
  const selectedTickets = ticketsWithNumbers.filter((t) =>
    selectedIds.has(t.id),
  );
  const unpaidSelectedTickets = selectedTickets.filter(
    (t) => t.paymentStatus === "RESERVED",
  );
  const activeSelectedTickets = selectedTickets.filter(
    (t) => t.status === "active",
  );
  const returnSelectedTickets = selectedTickets.filter(
    (t) => t.status === "rückgabe",
  );

  const handleBatchMarkForReturn = async () => {
    const ticketIds = activeSelectedTickets.map((t) => t.id);
    const result = await markTicketsForReturn(ticketIds, eventId);

    if (result.success) {
      toast.success(`${ticketIds.length} Ticket(s) als Rückgabe markiert`);
      clearSelection();
    } else {
      toast.error(result.error || "Fehler beim Markieren der Tickets");
    }
  };

  const paidSelectedTickets = selectedTickets.filter(
    (t) => t.paymentStatus === "PAID",
  );
  const printableSelectedTickets = paidSelectedTickets.filter(
    (t) => t.status === "active",
  );
  const handleBatchUnpaid = async () => {
    const result = await markTicketsAsUnpaid(
      paidSelectedTickets.map((t) => t.id),
      eventId,
    );
    if (result.success) {
      toast.success(
        `${paidSelectedTickets.length} Ticket(s) als reserviert zurückgesetzt`,
      );
      clearSelection();
    } else {
      toast.error(result.error || "Fehler beim Zurücksetzen der Zahlung");
    }
  };

  const handleBatchCancelReturn = async () => {
    const result = await cancelTicketReturns(
      returnSelectedTickets.map((t) => t.id),
      eventId,
    );
    if (result.success) {
      toast.success(`${returnSelectedTickets.length} Rückgabe(n) abgebrochen`);
      clearSelection();
    } else {
      toast.error(result.error || "Fehler beim Abbrechen der Rückgabe");
    }
  };

  const handleBatchDelete = async () => {
    const ids = selectedTickets.map((t) => t.id);
    const result = await deleteTicketsAction(ids, eventId);
    if (result.success) {
      toast.success(`${ids.length} Ticket(s) gelöscht`);
      clearSelection();
    } else {
      toast.error(result.error || "Fehler beim Löschen der Tickets");
    }
  };

  const scrollable = groups.length > SCROLL_FROM_ROWS;

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center gap-2 py-4">
        <Input
          placeholder="Nach Kunde suchen..."
          value={
            (table.getColumn("customer")?.getFilterValue() as string) ?? ""
          }
          onChange={(event) =>
            table.getColumn("customer")?.setFilterValue(event.target.value)
          }
          className="max-w-sm"
        />
        <span className="text-sm text-muted-foreground">
          {selectedIds.size} Ticket(s) ausgewählt
        </span>
        {selectedIds.size > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm">
                Aktionen für {selectedIds.size} Ticket(s)
                <ChevronDown className="ml-2 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {printableSelectedTickets.length > 0 && (
                <DropdownMenuItem onClick={() => setBatchPrintOpen(true)}>
                  <Printer className="mr-2 h-4 w-4" />
                  Tickets drucken ({printableSelectedTickets.length})
                </DropdownMenuItem>
              )}
              {unpaidSelectedTickets.length > 0 && (
                <DropdownMenuItem onClick={() => setBatchPaidDialogOpen(true)}>
                  <BanknoteArrowUp className="mr-2 h-4 w-4" />
                  Als bezahlt markieren ({unpaidSelectedTickets.length})
                </DropdownMenuItem>
              )}
              {paidSelectedTickets.length > 0 && (
                <DropdownMenuItem onClick={handleBatchUnpaid}>
                  <Undo2 className="mr-2 h-4 w-4" />
                  Als reserviert zurücksetzen ({paidSelectedTickets.length})
                </DropdownMenuItem>
              )}
              {activeSelectedTickets.length > 0 && (
                <DropdownMenuItem onClick={handleBatchMarkForReturn}>
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Rückgabe markieren ({activeSelectedTickets.length})
                </DropdownMenuItem>
              )}
              {returnSelectedTickets.length > 0 && (
                <DropdownMenuItem onClick={handleBatchCancelReturn}>
                  <Undo2 className="mr-2 h-4 w-4" />
                  Rückgabe abbrechen ({returnSelectedTickets.length})
                </DropdownMenuItem>
              )}
              {returnSelectedTickets.length > 0 && (
                <DropdownMenuItem
                  onClick={() => setBatchRefundDialogOpen(true)}
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Rückerstattung abschließen ({returnSelectedTickets.length})
                </DropdownMenuItem>
              )}
              {isAdmin && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setBatchDeleteOpen(true)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Löschen ({selectedIds.size})
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="ml-auto">
              Spalten <ChevronDown className="ml-2 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {table
              .getAllColumns()
              .filter((column) => column.getCanHide())
              .map((column) => {
                return (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    className="capitalize"
                    checked={column.getIsVisible()}
                    onCheckedChange={(value) =>
                      column.toggleVisibility(!!value)
                    }
                  >
                    {column.id}
                  </DropdownMenuCheckboxItem>
                );
              })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <DeleteConfirmationDialog
        open={batchDeleteOpen}
        onOpenChange={setBatchDeleteOpen}
        onConfirm={handleBatchDelete}
        title="Tickets löschen"
        description={`${selectedIds.size} Ticket(s) werden gelöscht. Das lässt sich nicht rückgängig machen.`}
      />

      <PrintTicketsDialog
        open={batchPrintOpen}
        onOpenChange={setBatchPrintOpen}
        ticketIds={printableSelectedTickets.map((t) => t.id)}
      />

      <MarkAsPaidDialog
        open={batchPaidDialogOpen}
        onOpenChange={setBatchPaidDialogOpen}
        ticketIds={unpaidSelectedTickets.map((t) => t.id)}
        eventId={eventId}
        onSuccess={clearSelection}
      />

      <CompleteBatchRefundDialog
        open={batchRefundDialogOpen}
        onOpenChange={setBatchRefundDialogOpen}
        tickets={returnSelectedTickets}
        eventId={eventId}
        waitingList={waitingList}
        onSuccess={clearSelection}
      />

      <div
        className={
          scrollable
            ? "max-h-[560px] overflow-auto rounded-md border"
            : "overflow-hidden rounded-md border"
        }
      >
        <Table>
          <TableHeader
            className={scrollable ? "sticky top-0 z-10 bg-white" : undefined}
          >
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className="bg-white hover:bg-white"
              >
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id} className="bg-white">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <React.Fragment key={row.id}>
                  <TableRow>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                  {expandedIds.has(row.id) && (
                    <TableRow className="hover:bg-transparent">
                      <TableCell
                        colSpan={columns.length}
                        className="bg-muted/30 p-0"
                      >
                        <TicketsOfCustomer
                          group={row.original}
                          eventId={eventId}
                          eventTitle={eventTitle}
                          eventDate={eventDate}
                          waitingList={waitingList}
                          isBusTour={isBusTour}
                          ticketTypes={ticketTypes}
                          isAdmin={isAdmin}
                          selectedIds={selectedIds}
                          toggleTickets={toggleTickets}
                        />
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  Noch keine Tickets verkauft
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="py-4 text-sm text-muted-foreground">
        {groups.length} Kunde(n) · {ticketsWithNumbers.length} Ticket(s)
        insgesamt
      </div>
    </div>
  );
}
