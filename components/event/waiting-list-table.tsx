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
  ChevronDown,
  Edit,
  MoreHorizontal,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog";
import { EditWaitingListDialog } from "@/components/event/edit-waiting-list-dialog";
import { WaitingListDetailsDialog } from "@/components/event/waiting-list-details-dialog";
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
  notifyWaitingListEntry,
  removeFromWaitingList,
} from "@/lib/actions/waiting-list";

type WaitingListEntry = {
  id: string;
  status: string;
  notifiedAt: Date | null;
  createdAt: Date;
  createdBy: string | null;
  customer: {
    parentId?: string | null;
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

type TicketType = {
  id: string;
  name: string;
  price: number;
};

type WaitingListEntryWithPosition = WaitingListEntry & {
  position: number;
};

/** Above this many entries the table scrolls instead of growing the page. */
const SCROLL_FROM_ROWS = 10;

function PositionCell({ entry }: { entry: WaitingListEntryWithPosition }) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="font-mono font-semibold hover:underline"
      >
        {entry.position}
      </button>
      <WaitingListDetailsDialog
        open={open}
        onOpenChange={setOpen}
        entry={{
          position: entry.position,
          status: entry.status,
          createdAt: entry.createdAt,
          notifiedAt: entry.notifiedAt,
          createdBy: entry.createdBy,
          customer: entry.customer,
          waitingListTicketTypes: entry.waitingListTicketTypes,
        }}
      />
    </>
  );
}

function ActionsCell({
  entry,
  eventId,
  isBusTour,
  ticketTypes,
}: {
  entry: WaitingListEntry;
  eventId: string;
  isBusTour: boolean;
  ticketTypes: TicketType[];
}) {
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [isNotifying, setIsNotifying] = React.useState(false);

  const handleDelete = async () => {
    const result = await removeFromWaitingList(entry.id, eventId);

    if (result.success) {
      toast.success("Erfolgreich von der Warteliste entfernt");
    } else {
      toast.error(result.error || "Fehler beim Entfernen von der Warteliste");
    }
  };

  const handleNotify = async () => {
    setIsNotifying(true);
    const result = await notifyWaitingListEntry(entry.id, eventId);

    if (result.success) {
      toast.success("Kunde als benachrichtigt markiert");
    } else {
      toast.error(result.error || "Fehler beim Benachrichtigen");
    }
    setIsNotifying(false);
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
          <DropdownMenuLabel>Aktionen</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <EditWaitingListDialog
            waitingListId={entry.id}
            eventId={eventId}
            currentTicketTypes={entry.waitingListTicketTypes.map((wlt) => ({
              ticketTypeId: wlt.ticketType.id,
              requestedTickets: wlt.requestedTickets,
            }))}
            isBusTour={isBusTour}
            customerName={`${entry.customer.firstName} ${entry.customer.lastName}`}
            customerParentId={entry.customer.parentId}
            ticketTypes={ticketTypes}
          >
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
              <Edit className="mr-2 h-4 w-4" />
              Bearbeiten
            </DropdownMenuItem>
          </EditWaitingListDialog>
          {entry.status === "waiting" && (
            <DropdownMenuItem onClick={handleNotify} disabled={isNotifying}>
              <Bell className="mr-2 h-4 w-4" />
              Als benachrichtigt markieren
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => setDeleteDialogOpen(true)}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Von Liste entfernen
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DeleteConfirmationDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDelete}
        itemName={`${entry.customer.firstName} ${entry.customer.lastName}`}
        description="Möchten Sie diesen Kunden wirklich von der Warteliste entfernen?"
      />
    </>
  );
}

const columns = (
  eventId: string,
  isBusTour: boolean,
  ticketTypes: TicketType[],
): ColumnDef<WaitingListEntryWithPosition>[] => [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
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
    accessorKey: "position",
    header: "Position",
    cell: ({ row }) => <PositionCell entry={row.original} />,
    enableSorting: true,
    enableHiding: false,
  },
  {
    accessorKey: "customer",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Kunde
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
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
    sortingFn: (rowA, rowB) => {
      const nameA = `${rowA.original.customer.lastName} ${rowA.original.customer.firstName}`;
      const nameB = `${rowB.original.customer.lastName} ${rowB.original.customer.firstName}`;
      return nameA.localeCompare(nameB);
    },
    filterFn: (row, _columnId, filterValue: string) => {
      const customer = row.original.customer;
      const fullName =
        `${customer.firstName} ${customer.lastName}`.toLowerCase();
      return fullName.includes(filterValue.toLowerCase());
    },
  },
  {
    accessorKey: "ticketTypes",
    header: "Gewünschte Tickets",
    cell: ({ row }) => {
      const ticketTypes = row.original.waitingListTicketTypes;
      return (
        <div className="space-y-1">
          {ticketTypes.map((wlt) => (
            <div key={wlt.id} className="flex items-center gap-2">
              <span className="font-medium">{wlt.ticketType.name}</span>
              <span className="text-sm text-muted-foreground">
                ({wlt.requestedTickets}x à{" "}
                {Number(wlt.ticketType.price).toFixed(2)}€)
              </span>
            </div>
          ))}
        </div>
      );
    },
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Hinzugefügt
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const date = new Date(row.getValue("createdAt"));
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
      const variant =
        status === "waiting"
          ? "secondary"
          : status === "notified"
            ? "default"
            : "outline";
      const label =
        status === "waiting"
          ? "Wartend"
          : status === "notified"
            ? "Benachrichtigt"
            : status;
      return <Badge variant={variant}>{label}</Badge>;
    },
  },
  {
    id: "actions",
    enableHiding: false,
    cell: ({ row }) => (
      <ActionsCell
        entry={row.original}
        eventId={eventId}
        isBusTour={isBusTour}
        ticketTypes={ticketTypes}
      />
    ),
  },
];

export function WaitingListTable({
  entries,
  eventId,
  isBusTour = false,
  ticketTypes = [],
}: {
  entries: WaitingListEntry[];
  eventId: string;
  isBusTour?: boolean;
  ticketTypes?: TicketType[];
}) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});
  const scrollable = entries.length > SCROLL_FROM_ROWS;

  // Add position numbers based on createdAt order
  const entriesWithPosition = React.useMemo(() => {
    return [...entries]
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      )
      .map((entry, index) => ({
        ...entry,
        position: index + 1,
      }));
  }, [entries]);

  const table = useReactTable({
    data: entriesWithPosition,
    columns: columns(eventId, isBusTour, ticketTypes),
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
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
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
                  colSpan={columns(eventId, isBusTour, ticketTypes).length}
                  className="h-24 text-center"
                >
                  Keine Einträge auf der Warteliste
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="py-4 text-sm text-muted-foreground">
        {table.getFilteredSelectedRowModel().rows.length} von {entries.length}{" "}
        Eintrag(en) ausgewählt
      </div>
    </div>
  );
}
