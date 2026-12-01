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
  CheckCircle2,
  ChevronDown,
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
  deleteTicketsAction,
  markTicketsAsUnpaid,
  markTicketsForReturn,
} from "@/lib/actions/tickets";
import type { payment_method, payment_status } from "@/lib/generated/prisma";

/** Above this many customers the table scrolls instead of growing the page. */
const SCROLL_FROM_ROWS = 10;

type TicketType = {
  id: string;
  name: string;
  price: number;
};

type Ticket = {
  id: string;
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

/** Actions for all tickets of one customer. Each one applies to every ticket it can. */
function GroupActionsCell({
  group,
  eventId,
  waitingList,
  isAdmin,
  ticketTypes,
  isBusTour,
}: {
  group: CustomerGroup;
  eventId: string;
  waitingList: WaitingListEntry[];
  isAdmin: boolean;
  ticketTypes: TicketType[];
  isBusTour: boolean;
}) {
  const [editOpen, setEditOpen] = React.useState(false);
  const [paidOpen, setPaidOpen] = React.useState(false);
  const [refundOpen, setRefundOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const unpaid = group.tickets.filter((t) => t.paymentStatus === "RESERVED");
  const paid = group.tickets.filter((t) => t.paymentStatus === "PAID");
  const active = group.tickets.filter((t) => t.status === "active");
  const returns = group.tickets.filter((t) => t.status === "rückgabe");
  const allIds = group.tickets.map((t) => t.id);
  const suffix = group.tickets.length > 1 ? ` (${group.tickets.length})` : "";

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
            Aktionen für{" "}
            {group.tickets.length > 1 ? "alle Tickets" : "dieses Ticket"}
          </DropdownMenuLabel>
          {group.tickets.length === 1 && (
            <DropdownMenuItem onClick={() => setEditOpen(true)}>
              <Pencil className="mr-2 h-4 w-4" />
              Bearbeiten
            </DropdownMenuItem>
          )}
          {unpaid.length > 0 && (
            <DropdownMenuItem onClick={() => setPaidOpen(true)}>
              <BanknoteArrowUp className="mr-2 h-4 w-4" />
              Als bezahlt markieren{suffix}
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
              Als reserviert zurücksetzen
              {group.tickets.length > 1 ? ` (${paid.length})` : ""}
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
              Rückgabe markieren
              {group.tickets.length > 1 ? ` (${active.length})` : ""}
            </DropdownMenuItem>
          )}
          {returns.length > 0 && (
            <DropdownMenuItem onClick={() => setRefundOpen(true)}>
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Rückerstattung abschließen
              {group.tickets.length > 1 ? ` (${returns.length})` : ""}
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
                Löschen{suffix}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {group.tickets.length === 1 && (
        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent>
            <EditSoldTicketForm
              ticket={{
                id: group.tickets[0].id,
                eventId,
                customerId: group.customer.id,
                ticketTypeId: group.tickets[0].ticketType.id,
                totalPrice: group.tickets[0].totalPrice,
                isBusTour,
                notes: group.tickets[0].notes,
              }}
              ticketTypes={ticketTypes}
              onSuccessAction={setEditOpen}
            />
          </DialogContent>
        </Dialog>
      )}

      <MarkAsPaidDialog
        open={paidOpen}
        onOpenChange={setPaidOpen}
        ticketIds={unpaid.map((t) => t.id)}
        eventId={eventId}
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
        description={
          group.tickets.length > 1
            ? `Alle ${group.tickets.length} Tickets von ${group.customer.firstName} ${group.customer.lastName} werden gelöscht. Das lässt sich nicht rückgängig machen.`
            : "Möchten Sie dieses Ticket wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden."
        }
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
      ? "bg-yellow-400 text-black hover:bg-yellow-400"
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

const createColumns = (
  eventId: string,
  eventTitle: string,
  eventDate: Date,
  waitingList: WaitingListEntry[],
  isBusTour: boolean,
  ticketTypes: TicketType[],
  isAdmin: boolean,
): ColumnDef<CustomerGroup>[] => [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllRowsSelected() ||
          (table.getIsSomeRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllRowsSelected(!!value)}
        aria-label="Alle auswählen"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Kunde auswählen"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    id: "ticketNumber",
    accessorFn: (group) => group.firstTicketNumber,
    header: "Ticket Nr.",
    cell: ({ row }) => (
      <div className="flex flex-wrap gap-x-1">
        {row.original.tickets.map((ticket, index) => (
          <span key={ticket.id} className="whitespace-nowrap">
            <TicketNumberCell
              ticket={ticket}
              eventId={eventId}
              eventTitle={eventTitle}
              eventDate={eventDate}
              isBusTour={isBusTour}
            />
            {index < row.original.tickets.length - 1 ? "," : ""}
          </span>
        ))}
      </div>
    ),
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
        eventId={eventId}
        waitingList={waitingList}
        isAdmin={isAdmin}
        ticketTypes={ticketTypes}
        isBusTour={isBusTour}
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
  const [rowSelection, setRowSelection] = React.useState({});
  const [batchRefundDialogOpen, setBatchRefundDialogOpen] =
    React.useState(false);
  const [batchPaidDialogOpen, setBatchPaidDialogOpen] = React.useState(false);

  // Ticket numbers follow the purchase order. Secondary sort by ID keeps batch
  // purchases (same purchaseDate) in a stable order.
  const ticketsWithNumbers = React.useMemo(() => {
    return [...tickets]
      .sort((a, b) => {
        const dateDiff =
          new Date(a.purchaseDate).getTime() -
          new Date(b.purchaseDate).getTime();
        if (dateDiff !== 0) return dateDiff;
        return a.id.localeCompare(b.id);
      })
      .map((ticket, index) => ({
        ...ticket,
        ticketNumber: index + 1,
      }));
  }, [tickets]);

  const groups = React.useMemo(
    () => groupByCustomer(ticketsWithNumbers),
    [ticketsWithNumbers],
  );

  const columns = React.useMemo(
    () =>
      createColumns(
        eventId,
        eventTitle,
        eventDate,
        waitingList,
        isBusTour,
        ticketTypes,
        isAdmin,
      ),
    [
      eventId,
      eventTitle,
      eventDate,
      waitingList,
      isBusTour,
      ticketTypes,
      isAdmin,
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
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  });

  // Batch actions act on every ticket of the selected customers.
  const selectedTickets = table
    .getFilteredSelectedRowModel()
    .rows.flatMap((row) => row.original.tickets);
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
      table.resetRowSelection();
    } else {
      toast.error(result.error || "Fehler beim Markieren der Tickets");
    }
  };

  const scrollable = groups.length > SCROLL_FROM_ROWS;
  const selectedCount = table.getFilteredSelectedRowModel().rows.length;

  return (
    <div className="w-full">
      <div className="flex items-center gap-2 py-4">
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
        {unpaidSelectedTickets.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setBatchPaidDialogOpen(true)}
          >
            <BanknoteArrowUp className="mr-2 h-4 w-4" />
            {unpaidSelectedTickets.length} als bezahlt markieren
          </Button>
        )}
        {activeSelectedTickets.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleBatchMarkForReturn}
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            {activeSelectedTickets.length} Rückgabe markieren
          </Button>
        )}
        {returnSelectedTickets.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setBatchRefundDialogOpen(true)}
          >
            <CheckCircle2 className="mr-2 h-4 w-4" />
            {returnSelectedTickets.length} Rückerstattung abschließen
          </Button>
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

      <MarkAsPaidDialog
        open={batchPaidDialogOpen}
        onOpenChange={setBatchPaidDialogOpen}
        ticketIds={unpaidSelectedTickets.map((t) => t.id)}
        eventId={eventId}
        onSuccess={() => table.resetRowSelection()}
      />

      <CompleteBatchRefundDialog
        open={batchRefundDialogOpen}
        onOpenChange={setBatchRefundDialogOpen}
        tickets={returnSelectedTickets}
        eventId={eventId}
        waitingList={waitingList}
        onSuccess={() => table.resetRowSelection()}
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
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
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
        {selectedCount} von {groups.length} Kunde(n) ausgewählt ·{" "}
        {ticketsWithNumbers.length} Ticket(s) insgesamt
      </div>
    </div>
  );
}
