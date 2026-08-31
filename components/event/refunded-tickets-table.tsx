"use client";

import {
  type ColumnDef,
  type ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
  type VisibilityState,
} from "@tanstack/react-table";
import { ArrowUpDown, Bell, CheckCircle2, ChevronDown, Clock, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";
import { REFUND_STATUS_BADGE, RefundDetailsDialog } from "@/components/event/refund-details-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { updateRefundStatus, updateRefundStatuses } from "@/lib/actions/tickets";
import type { payment_method } from "@/lib/generated/prisma";
import { PAYMENT_METHOD_LABELS } from "@/lib/utils";

type RefundedTicket = {
  id: string;
  totalPrice: number;
  status: string;
  paymentMethod: payment_method | null;
  refundDate: Date;
  originalPurchaseDate: Date;
  completedAt: Date | null;
  refundedBy: string | null;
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

type RefundedTicketWithNumber = RefundedTicket & {
  refundNumber: number;
};

type RefundStatus = "pending" | "completed" | "benachrichtigt";

const STATUS_TOASTS: Record<RefundStatus, string> = {
  completed: "Rückerstattung abgeschlossen",
  pending: "Rückerstattung als ausstehend markiert",
  benachrichtigt: "Kunde als benachrichtigt markiert",
};

function RefundNumberCell({ refundedTicket }: { refundedTicket: RefundedTicketWithNumber }) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="font-mono font-semibold hover:underline">
        #{refundedTicket.refundNumber}
      </button>
      <RefundDetailsDialog
        open={open}
        onOpenChange={setOpen}
        refund={{
          refundNumber: refundedTicket.refundNumber,
          status: refundedTicket.status,
          totalPrice: refundedTicket.totalPrice,
          paymentMethod: refundedTicket.paymentMethod,
          refundDate: refundedTicket.refundDate,
          originalPurchaseDate: refundedTicket.originalPurchaseDate,
          completedAt: refundedTicket.completedAt,
          refundedBy: refundedTicket.refundedBy,
          customer: refundedTicket.customer,
          ticketType: refundedTicket.ticketType,
        }}
      />
    </>
  );
}

function ActionsCell({ refundedTicket, eventId }: { refundedTicket: RefundedTicketWithNumber; eventId: string }) {
  const [isUpdating, setIsUpdating] = React.useState(false);

  const handleStatusChange = async (newStatus: "pending" | "completed" | "benachrichtigt") => {
    setIsUpdating(true);
    const result = await updateRefundStatus(refundedTicket.id, eventId, newStatus);

    if (result.success) {
      toast.success(STATUS_TOASTS[newStatus]);
    } else {
      toast.error(result.error || "Fehler beim Aktualisieren des Status");
    }
    setIsUpdating(false);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0">
          <span className="sr-only">Menü öffnen</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Aktionen</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {refundedTicket.status !== "benachrichtigt" && (
          <DropdownMenuItem onClick={() => handleStatusChange("benachrichtigt")} disabled={isUpdating}>
            <Bell className="mr-2 h-4 w-4" />
            Als benachrichtigt markieren
          </DropdownMenuItem>
        )}
        {refundedTicket.status !== "completed" && (
          <DropdownMenuItem onClick={() => handleStatusChange("completed")} disabled={isUpdating}>
            <CheckCircle2 className="mr-2 h-4 w-4" />
            Rückerstattung abschließen
          </DropdownMenuItem>
        )}
        {refundedTicket.status !== "pending" && (
          <DropdownMenuItem onClick={() => handleStatusChange("pending")} disabled={isUpdating}>
            <Clock className="mr-2 h-4 w-4" />
            Als ausstehend markieren
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const createColumns = (eventId: string): ColumnDef<RefundedTicketWithNumber>[] => [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Alle auswählen"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Zeile auswählen"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "refundNumber",
    header: "Nr.",
    cell: ({ row }) => <RefundNumberCell refundedTicket={row.original} />,
    enableSorting: true,
    enableHiding: false,
  },
  {
    accessorKey: "customer",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Kunde
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const customer = row.original.customer;
      return (
        <Link href={`/kunden/${customer.id}`} className="font-medium hover:underline">
          {customer.firstName} {customer.lastName}
        </Link>
      );
    },
    sortingFn: (rowA, rowB) => {
      const nameA = `${rowA.original.customer.lastName} ${rowA.original.customer.firstName}`;
      const nameB = `${rowB.original.customer.lastName} ${rowB.original.customer.firstName}`;
      return nameA.localeCompare(nameB);
    },
    filterFn: (row, _columnId, filterValue: string) => {
      const customer = row.original.customer;
      const fullName = `${customer.firstName} ${customer.lastName}`.toLowerCase();
      return fullName.includes(filterValue.toLowerCase());
    },
  },
  {
    accessorKey: "ticketType",
    header: "Tickettyp",
    cell: ({ row }) => <div>{row.original.ticketType.name}</div>,
  },
  {
    accessorKey: "totalPrice",
    header: "Betrag",
    cell: ({ row }) => {
      const price = row.getValue("totalPrice") as number;
      return <div>{price.toFixed(2)}€</div>;
    },
  },
  {
    accessorKey: "paymentMethod",
    header: "Zahlungsart",
    cell: ({ row }) => {
      const method = row.original.paymentMethod;
      if (!method) return <span className="text-muted-foreground">—</span>;
      return <div>{PAYMENT_METHOD_LABELS[method]}</div>;
    },
  },
  {
    accessorKey: "originalPurchaseDate",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Urspr. Reservierungsdatum
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const date = new Date(row.getValue("originalPurchaseDate"));
      return (
        <div>
          {date.toLocaleDateString("de-DE", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })}
        </div>
      );
    },
  },
  {
    accessorKey: "refundDate",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Rückgabedatum
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const date = new Date(row.getValue("refundDate"));
      return (
        <div>
          {date.toLocaleDateString("de-DE", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })}
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string;
      const config = REFUND_STATUS_BADGE[status] ?? REFUND_STATUS_BADGE.pending;
      return (
        <Badge variant={config.variant} className={config.className}>
          {config.label}
        </Badge>
      );
    },
  },
  {
    id: "actions",
    enableHiding: false,
    cell: ({ row }) => <ActionsCell refundedTicket={row.original} eventId={eventId} />,
  },
];

export function RefundedTicketsTable({
  refundedTickets,
  eventId,
}: {
  refundedTickets: RefundedTicket[];
  eventId: string;
}) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});

  // Sort refunded tickets by refund date to assign numbers
  const refundedTicketsWithNumbers = React.useMemo(() => {
    return [...refundedTickets]
      .sort((a, b) => {
        const dateDiff = new Date(a.refundDate).getTime() - new Date(b.refundDate).getTime();
        if (dateDiff !== 0) return dateDiff;
        return a.id.localeCompare(b.id);
      })
      .map((ticket, index) => ({
        ...ticket,
        refundNumber: index + 1,
      }));
  }, [refundedTickets]);

  const table = useReactTable({
    data: refundedTicketsWithNumbers,
    columns: createColumns(eventId),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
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

  const selectedRows = table.getFilteredSelectedRowModel().rows;
  const selectedRefunds = selectedRows.map((row) => row.original);
  const pendingSelectedRefunds = selectedRefunds.filter((r) => r.status === "pending");
  const completedSelectedRefunds = selectedRefunds.filter((r) => r.status === "completed");
  const notifiableSelectedRefunds = selectedRefunds.filter((r) => r.status !== "benachrichtigt");

  const handleBatchComplete = async () => {
    const refundIds = pendingSelectedRefunds.map((r) => r.id);
    const result = await updateRefundStatuses(refundIds, eventId, "completed");

    if (result.success) {
      toast.success(`${refundIds.length} Rückerstattung(en) abgeschlossen`);
      table.resetRowSelection();
    } else {
      toast.error(result.error || "Fehler beim Aktualisieren der Status");
    }
  };

  const handleBatchPending = async () => {
    const refundIds = completedSelectedRefunds.map((r) => r.id);
    const result = await updateRefundStatuses(refundIds, eventId, "pending");

    if (result.success) {
      toast.success(`${refundIds.length} Rückerstattung(en) als ausstehend markiert`);
      table.resetRowSelection();
    } else {
      toast.error(result.error || "Fehler beim Aktualisieren der Status");
    }
  };

  const handleBatchNotify = async () => {
    const refundIds = notifiableSelectedRefunds.map((r) => r.id);
    const result = await updateRefundStatuses(refundIds, eventId, "benachrichtigt");

    if (result.success) {
      toast.success(`${refundIds.length} Kunde(n) als benachrichtigt markiert`);
      table.resetRowSelection();
    } else {
      toast.error(result.error || "Fehler beim Aktualisieren der Status");
    }
  };

  return (
    <div className="w-full">
      <div className="flex items-center gap-2 py-4">
        <Input
          placeholder="Nach Kunde suchen..."
          value={(table.getColumn("customer")?.getFilterValue() as string) ?? ""}
          onChange={(event) => table.getColumn("customer")?.setFilterValue(event.target.value)}
          className="max-w-sm"
        />
        {pendingSelectedRefunds.length > 0 && (
          <Button variant="outline" size="sm" onClick={handleBatchComplete}>
            <CheckCircle2 className="mr-2 h-4 w-4" />
            {pendingSelectedRefunds.length} Rückerstattung(en) abschließen
          </Button>
        )}
        {notifiableSelectedRefunds.length > 0 && (
          <Button variant="outline" size="sm" onClick={handleBatchNotify}>
            <Bell className="mr-2 h-4 w-4" />
            {notifiableSelectedRefunds.length} als benachrichtigt markieren
          </Button>
        )}
        {completedSelectedRefunds.length > 0 && (
          <Button variant="outline" size="sm" onClick={handleBatchPending}>
            <Clock className="mr-2 h-4 w-4" />
            {completedSelectedRefunds.length} als ausstehend markieren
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
                    onCheckedChange={(value) => column.toggleVisibility(!!value)}
                  >
                    {column.id}
                  </DropdownMenuCheckboxItem>
                );
              })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={createColumns(eventId).length} className="h-24 text-center">
                  Keine Rückerstattungen vorhanden
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-end space-x-2 py-4">
        <div className="text-muted-foreground flex-1 text-sm">
          {table.getFilteredSelectedRowModel().rows.length} von {table.getFilteredRowModel().rows.length} Zeile(n)
          ausgewählt.
        </div>
        <div className="space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Zurück
          </Button>
          <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
            Weiter
          </Button>
        </div>
      </div>
    </div>
  );
}
