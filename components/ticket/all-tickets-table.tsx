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
import { ArrowUpDown, ChevronDown } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { PaymentBadge } from "@/components/ticket/payment-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { payment_method, payment_status } from "@/lib/generated/prisma";

export type AllTicketsRow = {
  id: string;
  quantity: number;
  totalPrice: number;
  status: string;
  paymentStatus: payment_status;
  paymentMethod: payment_method | null;
  paidAt: Date | null;
  paidBy: string | null;
  purchaseDate: Date;
  soldBy: string | null;
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    isMember: boolean;
  };
  event: {
    id: string;
    title: string;
    date: Date;
    bus: boolean;
  };
  ticketType: {
    id: string;
    name: string;
  };
};

const columns: ColumnDef<AllTicketsRow>[] = [
  {
    id: "customer",
    accessorFn: (row) => `${row.customer.firstName} ${row.customer.lastName}`,
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
        Kunde
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const customer = row.original.customer;
      return (
        <div className="flex items-center gap-2">
          <Link href={`/kunden/${customer.id}`} className="font-medium hover:underline">
            {customer.firstName} {customer.lastName}
          </Link>
          {customer.isMember && <Badge variant="secondary">Mitglied</Badge>}
        </div>
      );
    },
  },
  {
    id: "event",
    accessorFn: (row) => row.event.title,
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
        Veranstaltung
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const event = row.original.event;
      return (
        <div className="flex items-center gap-2">
          <Link href={`/veranstaltungen/${event.id}`} className="hover:underline">
            {event.title}
          </Link>
          {event.bus && <Badge variant="secondary">Bus</Badge>}
        </div>
      );
    },
  },
  {
    id: "eventDate",
    accessorFn: (row) => row.event.date,
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
        Veranstaltungsdatum
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const date = new Date(row.original.event.date);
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
    sortingFn: (a, b) => new Date(a.original.event.date).getTime() - new Date(b.original.event.date).getTime(),
  },
  {
    id: "ticketType",
    accessorFn: (row) => row.ticketType.name,
    header: "Ticket-Typ",
    cell: ({ row }) => <div>{row.original.ticketType.name}</div>,
  },
  {
    accessorKey: "totalPrice",
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
        Preis
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const price = row.getValue("totalPrice") as number;
      return <div>{price.toFixed(2)}€</div>;
    },
  },
  {
    accessorKey: "paymentStatus",
    header: "Zahlung",
    cell: ({ row }) => (
      <PaymentBadge paymentStatus={row.original.paymentStatus} paymentMethod={row.original.paymentMethod} />
    ),
  },
  {
    accessorKey: "purchaseDate",
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
        Reserviert am
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const date = new Date(row.getValue("purchaseDate") as Date);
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
];

export function AllTicketsTable({ data }: { data: AllTicketsRow[] }) {
  const [sorting, setSorting] = React.useState<SortingState>([{ id: "purchaseDate", desc: true }]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
  const [globalFilter, setGlobalFilter] = React.useState("");

  const table = useReactTable({
    data,
    columns,
    state: { sorting, columnFilters, columnVisibility, globalFilter },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: (row, _columnId, filterValue) => {
      const search = String(filterValue).toLowerCase();
      const customer = `${row.original.customer.firstName} ${row.original.customer.lastName}`.toLowerCase();
      const event = row.original.event.title.toLowerCase();
      const ticketType = row.original.ticketType.name.toLowerCase();
      return customer.includes(search) || event.includes(search) || ticketType.includes(search);
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <div className="w-full">
      <div className="flex items-center gap-2 py-4">
        <Input
          placeholder="Nach Kunde, Veranstaltung oder Ticket-Typ suchen..."
          value={globalFilter}
          onChange={(e) => setGlobalFilter(e.target.value)}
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
              .map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  className="capitalize"
                  checked={column.getIsVisible()}
                  onCheckedChange={(value) => column.toggleVisibility(!!value)}
                >
                  {column.id}
                </DropdownMenuCheckboxItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  Keine Tickets gefunden.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-end space-x-2 py-4">
        <div className="flex-1 text-sm text-muted-foreground">{table.getFilteredRowModel().rows.length} Ticket(s)</div>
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
