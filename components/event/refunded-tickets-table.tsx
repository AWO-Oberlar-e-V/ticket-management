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
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  MoreHorizontal,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";
import {
  REFUND_STATUS_BADGE,
  RefundDetailsDialog,
} from "@/components/event/refund-details-dialog";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  updateRefundStatus,
  updateRefundStatuses,
} from "@/lib/actions/tickets";
import type { payment_method } from "@/lib/generated/prisma";
import { formatNumberRanges } from "@/lib/number-ranges";
import { PAYMENT_METHOD_LABELS } from "@/lib/utils";

/** Above this many customers the table scrolls instead of growing the page. */
const SCROLL_FROM_ROWS = 10;

type RefundedTicket = {
  id: string;
  /** Number of the original ticket; null for refunds recorded before it was stored. */
  ticketNumber: number | null;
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

/** All refunds of one customer for this event, shown as one row. */
type RefundGroup = {
  customerId: string;
  customer: RefundedTicket["customer"];
  refunds: RefundedTicketWithNumber[];
  totalPrice: number;
  firstRefundNumber: number;
  firstRefundDate: number;
  firstPurchase: number;
};

type RefundStatus = "pending" | "completed" | "benachrichtigt";

const STATUS_TOASTS: Record<RefundStatus, string> = {
  completed: "Rückerstattung abgeschlossen",
  pending: "Rückerstattung als ausstehend markiert",
  benachrichtigt: "Kunde als benachrichtigt markiert",
};

type ColumnContext = {
  eventId: string;
  expandedIds: Set<string>;
  toggleExpanded: (id: string) => void;
  selectedIds: Set<string>;
  toggleRefunds: (ids: string[], on: boolean) => void;
  allRefundIds: string[];
};

function groupByCustomer(refunds: RefundedTicketWithNumber[]): RefundGroup[] {
  const groups = new Map<string, RefundGroup>();
  for (const refund of refunds) {
    const refundDate = new Date(refund.refundDate).getTime();
    const purchase = new Date(refund.originalPurchaseDate).getTime();
    const existing = groups.get(refund.customer.id);
    if (existing) {
      existing.refunds.push(refund);
      existing.totalPrice += refund.totalPrice;
      existing.firstRefundDate = Math.min(existing.firstRefundDate, refundDate);
      existing.firstPurchase = Math.min(existing.firstPurchase, purchase);
    } else {
      groups.set(refund.customer.id, {
        customerId: refund.customer.id,
        customer: refund.customer,
        refunds: [refund],
        totalPrice: refund.totalPrice,
        firstRefundNumber: refund.ticketNumber ?? refund.refundNumber,
        firstRefundDate: refundDate,
        firstPurchase: purchase,
      });
    }
  }
  return [...groups.values()].sort(
    (a, b) => a.firstRefundNumber - b.firstRefundNumber,
  );
}

/** Checkbox state for a set of refunds: all, some or none selected. */
function selectionState(
  ids: string[],
  selectedIds: Set<string>,
): boolean | "indeterminate" {
  const count = ids.filter((id) => selectedIds.has(id)).length;
  if (count === 0) return false;
  if (count === ids.length) return true;
  return "indeterminate";
}

function RefundNumberCell({
  refundedTicket,
}: {
  refundedTicket: RefundedTicketWithNumber;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="font-mono font-semibold hover:underline"
      >
        #{refundedTicket.ticketNumber ?? "–"}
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

/** Status changes for one refund. */
function RefundActionsCell({
  refundedTicket,
  eventId,
}: {
  refundedTicket: RefundedTicket;
  eventId: string;
}) {
  const [isUpdating, setIsUpdating] = React.useState(false);

  const handleStatusChange = async (newStatus: RefundStatus) => {
    setIsUpdating(true);
    const result = await updateRefundStatus(
      refundedTicket.id,
      eventId,
      newStatus,
    );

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
        <DropdownMenuLabel>Aktionen für dieses Ticket</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <StatusMenuItems
          status={refundedTicket.status}
          onChange={handleStatusChange}
          disabled={isUpdating}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function StatusMenuItems({
  status,
  onChange,
  disabled,
}: {
  status: string;
  onChange: (newStatus: RefundStatus) => void;
  disabled: boolean;
}) {
  return (
    <>
      {status !== "benachrichtigt" && (
        <DropdownMenuItem
          onClick={() => onChange("benachrichtigt")}
          disabled={disabled}
        >
          <Bell className="mr-2 h-4 w-4" />
          Als benachrichtigt markieren
        </DropdownMenuItem>
      )}
      {status !== "completed" && (
        <DropdownMenuItem
          onClick={() => onChange("completed")}
          disabled={disabled}
        >
          <CheckCircle2 className="mr-2 h-4 w-4" />
          Rückerstattung abschließen
        </DropdownMenuItem>
      )}
      {status !== "pending" && (
        <DropdownMenuItem
          onClick={() => onChange("pending")}
          disabled={disabled}
        >
          <Clock className="mr-2 h-4 w-4" />
          Als ausstehend markieren
        </DropdownMenuItem>
      )}
    </>
  );
}

/** Status changes for all refunds of one customer. */
function GroupActionsCell({
  group,
  eventId,
}: {
  group: RefundGroup;
  eventId: string;
}) {
  const [busy, setBusy] = React.useState(false);
  const count = group.refunds.length;

  const apply = async (ids: string[], status: RefundStatus) => {
    setBusy(true);
    const result = await updateRefundStatuses(ids, eventId, status);
    if (result.success) {
      toast.success(STATUS_TOASTS[status]);
    } else {
      toast.error(result.error || "Fehler beim Aktualisieren der Status");
    }
    setBusy(false);
  };

  const notNotified = group.refunds.filter(
    (r) => r.status !== "benachrichtigt",
  );
  const pending = group.refunds.filter((r) => r.status === "pending");
  const completed = group.refunds.filter((r) => r.status === "completed");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0">
          <span className="sr-only">Menü öffnen</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Aktionen für alle {count} Tickets</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {notNotified.length > 0 && (
          <DropdownMenuItem
            disabled={busy}
            onClick={() =>
              apply(
                notNotified.map((r) => r.id),
                "benachrichtigt",
              )
            }
          >
            <Bell className="mr-2 h-4 w-4" />
            Als benachrichtigt markieren ({notNotified.length})
          </DropdownMenuItem>
        )}
        {pending.length > 0 && (
          <DropdownMenuItem
            disabled={busy}
            onClick={() =>
              apply(
                pending.map((r) => r.id),
                "completed",
              )
            }
          >
            <CheckCircle2 className="mr-2 h-4 w-4" />
            Rückerstattung abschließen ({pending.length})
          </DropdownMenuItem>
        )}
        {completed.length > 0 && (
          <DropdownMenuItem
            disabled={busy}
            onClick={() =>
              apply(
                completed.map((r) => r.id),
                "pending",
              )
            }
          >
            <Clock className="mr-2 h-4 w-4" />
            Als ausstehend markieren ({completed.length})
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function StatusCell({ refunds }: { refunds: RefundedTicket[] }) {
  const statuses = [...new Set(refunds.map((r) => r.status))];
  const config = (status: string) =>
    REFUND_STATUS_BADGE[status] ?? REFUND_STATUS_BADGE.pending;

  if (statuses.length === 1) {
    const c = config(statuses[0]);
    return (
      <Badge variant={c.variant} className={c.className}>
        {c.label}
      </Badge>
    );
  }
  return (
    <div className="flex flex-wrap gap-1">
      {statuses.map((status) => {
        const c = config(status);
        return (
          <Badge key={status} variant={c.variant} className={c.className}>
            {refunds.filter((r) => r.status === status).length} × {c.label}
          </Badge>
        );
      })}
    </div>
  );
}

/** The individual refunds of an expanded customer row. No header: the row above has it. */
function RefundsOfCustomer({
  group,
  eventId,
  selectedIds,
  toggleRefunds,
}: {
  group: RefundGroup;
  eventId: string;
  selectedIds: Set<string>;
  toggleRefunds: (ids: string[], on: boolean) => void;
}) {
  return (
    <div className="px-4 py-3">
      <Table>
        <TableBody>
          {group.refunds.map((refund) => (
            <TableRow key={refund.id} className="hover:bg-transparent">
              <TableCell className="w-10">
                <Checkbox
                  checked={selectedIds.has(refund.id)}
                  onCheckedChange={(value) =>
                    toggleRefunds([refund.id], !!value)
                  }
                  aria-label="Ticket auswählen"
                />
              </TableCell>
              <TableCell>
                <RefundNumberCell refundedTicket={refund} />
              </TableCell>
              <TableCell>{refund.ticketType.name}</TableCell>
              <TableCell>{refund.totalPrice.toFixed(2)}€</TableCell>
              <TableCell>
                {refund.paymentMethod ? (
                  PAYMENT_METHOD_LABELS[refund.paymentMethod]
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell>
                {new Date(refund.originalPurchaseDate).toLocaleDateString(
                  "de-DE",
                )}
              </TableCell>
              <TableCell>
                {new Date(refund.refundDate).toLocaleDateString("de-DE")}
              </TableCell>
              <TableCell>
                <StatusCell refunds={[refund]} />
              </TableCell>
              <TableCell>
                <RefundActionsCell refundedTicket={refund} eventId={eventId} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

const createColumns = (ctx: ColumnContext): ColumnDef<RefundGroup>[] => [
  {
    id: "select",
    header: () => (
      <Checkbox
        checked={selectionState(ctx.allRefundIds, ctx.selectedIds)}
        onCheckedChange={(value) =>
          ctx.toggleRefunds(ctx.allRefundIds, !!value)
        }
        aria-label="Alle auswählen"
      />
    ),
    cell: ({ row }) => {
      const ids = row.original.refunds.map((r) => r.id);
      return (
        <Checkbox
          checked={selectionState(ids, ctx.selectedIds)}
          onCheckedChange={(value) => ctx.toggleRefunds(ids, !!value)}
          aria-label="Alle Tickets des Kunden auswählen"
        />
      );
    },
    enableSorting: false,
    enableHiding: false,
  },
  {
    id: "refundNumber",
    accessorFn: (group) => group.firstRefundNumber,
    header: "Ticket Nr.",
    cell: ({ row }) => {
      const isOpen = ctx.expandedIds.has(row.id);
      return (
        <div className="flex items-center gap-2">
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
          <span className="whitespace-nowrap font-mono font-semibold">
            {formatNumberRanges(
              row.original.refunds.map((r) => r.ticketNumber ?? r.refundNumber),
              "#",
            )}
          </span>
        </div>
      );
    },
    enableSorting: true,
    enableHiding: false,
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
        ...new Set(row.original.refunds.map((r) => r.ticketType.name)),
      ];
      return <div>{names.join(", ")}</div>;
    },
  },
  {
    id: "quantity",
    accessorFn: (group) => group.refunds.length,
    header: "Tickets",
    cell: ({ row }) => (
      <div className="tabular-nums">{row.original.refunds.length}</div>
    ),
  },
  {
    id: "totalPrice",
    accessorFn: (group) => group.totalPrice,
    header: "Betrag",
    cell: ({ row }) => <div>{row.original.totalPrice.toFixed(2)}€</div>,
  },
  {
    id: "paymentMethod",
    header: "Zahlungsart",
    cell: ({ row }) => {
      const methods = [
        ...new Set(row.original.refunds.map((r) => r.paymentMethod)),
      ];
      if (methods.length === 1 && methods[0])
        return <div>{PAYMENT_METHOD_LABELS[methods[0]]}</div>;
      if (methods.every((m) => !m))
        return <span className="text-muted-foreground">—</span>;
      return <div>gemischt</div>;
    },
  },
  {
    id: "originalPurchaseDate",
    accessorFn: (group) => group.firstPurchase,
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Urspr. Reservierungsdatum
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => (
      <div>
        {new Date(row.original.firstPurchase).toLocaleDateString("de-DE")}
      </div>
    ),
  },
  {
    id: "refundDate",
    accessorFn: (group) => group.firstRefundDate,
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Rückgabedatum
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => (
      <div>
        {new Date(row.original.firstRefundDate).toLocaleDateString("de-DE")}
      </div>
    ),
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => <StatusCell refunds={row.original.refunds} />,
  },
  {
    id: "actions",
    enableHiding: false,
    cell: ({ row }) => (
      <GroupActionsCell group={row.original} eventId={ctx.eventId} />
    ),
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
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(new Set());

  const toggleExpanded = React.useCallback((id: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleRefunds = React.useCallback((ids: string[], on: boolean) => {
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

  // Sort refunds by refund date to assign numbers
  const refundedTicketsWithNumbers = React.useMemo(() => {
    return [...refundedTickets]
      .sort((a, b) => {
        const dateDiff =
          new Date(a.refundDate).getTime() - new Date(b.refundDate).getTime();
        if (dateDiff !== 0) return dateDiff;
        return a.id.localeCompare(b.id);
      })
      .map((ticket, index) => ({
        ...ticket,
        refundNumber: index + 1,
      }));
  }, [refundedTickets]);

  const groups = React.useMemo(
    () => groupByCustomer(refundedTicketsWithNumbers),
    [refundedTicketsWithNumbers],
  );
  const allRefundIds = React.useMemo(
    () => refundedTicketsWithNumbers.map((r) => r.id),
    [refundedTicketsWithNumbers],
  );

  const columns = React.useMemo(
    () =>
      createColumns({
        eventId,
        expandedIds,
        toggleExpanded,
        selectedIds,
        toggleRefunds,
        allRefundIds,
      }),
    [
      eventId,
      expandedIds,
      toggleExpanded,
      selectedIds,
      toggleRefunds,
      allRefundIds,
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

  // Batch actions act on the individually selected refunds.
  const selectedRefunds = refundedTicketsWithNumbers.filter((r) =>
    selectedIds.has(r.id),
  );
  const pendingSelectedRefunds = selectedRefunds.filter(
    (r) => r.status === "pending",
  );
  const completedSelectedRefunds = selectedRefunds.filter(
    (r) => r.status === "completed",
  );
  const notifiableSelectedRefunds = selectedRefunds.filter(
    (r) => r.status !== "benachrichtigt",
  );

  const handleBatchComplete = async () => {
    const refundIds = pendingSelectedRefunds.map((r) => r.id);
    const result = await updateRefundStatuses(refundIds, eventId, "completed");

    if (result.success) {
      toast.success(`${refundIds.length} Rückerstattung(en) abgeschlossen`);
      clearSelection();
    } else {
      toast.error(result.error || "Fehler beim Aktualisieren der Status");
    }
  };

  const handleBatchPending = async () => {
    const refundIds = completedSelectedRefunds.map((r) => r.id);
    const result = await updateRefundStatuses(refundIds, eventId, "pending");

    if (result.success) {
      toast.success(
        `${refundIds.length} Rückerstattung(en) als ausstehend markiert`,
      );
      clearSelection();
    } else {
      toast.error(result.error || "Fehler beim Aktualisieren der Status");
    }
  };

  const handleBatchNotify = async () => {
    const refundIds = notifiableSelectedRefunds.map((r) => r.id);
    const result = await updateRefundStatuses(
      refundIds,
      eventId,
      "benachrichtigt",
    );

    if (result.success) {
      toast.success(`${refundIds.length} Kunde(n) als benachrichtigt markiert`);
      clearSelection();
    } else {
      toast.error(result.error || "Fehler beim Aktualisieren der Status");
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
              {pendingSelectedRefunds.length > 0 && (
                <DropdownMenuItem onClick={handleBatchComplete}>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Rückerstattung abschließen ({pendingSelectedRefunds.length})
                </DropdownMenuItem>
              )}
              {notifiableSelectedRefunds.length > 0 && (
                <DropdownMenuItem onClick={handleBatchNotify}>
                  <Bell className="mr-2 h-4 w-4" />
                  Als benachrichtigt markieren (
                  {notifiableSelectedRefunds.length})
                </DropdownMenuItem>
              )}
              {completedSelectedRefunds.length > 0 && (
                <DropdownMenuItem onClick={handleBatchPending}>
                  <Clock className="mr-2 h-4 w-4" />
                  Als ausstehend markieren ({completedSelectedRefunds.length})
                </DropdownMenuItem>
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
                        <RefundsOfCustomer
                          group={row.original}
                          eventId={eventId}
                          selectedIds={selectedIds}
                          toggleRefunds={toggleRefunds}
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
                  Keine Rückerstattungen vorhanden
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="py-4 text-sm text-muted-foreground">
        {groups.length} Kunde(n) · {refundedTicketsWithNumbers.length} Ticket(s)
        insgesamt
      </div>
    </div>
  );
}
