"use client";

import { Customer } from "@/prisma/generated";
import { formatPhoneNumber } from "@/utils/formatPhoneNumber";
import { ColumnDef } from "@tanstack/react-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Button } from "../ui/button";
import { MoreHorizontal } from "lucide-react";
import { deleteCustomerAction } from "@/actions/customer";

export const customerColumns: ColumnDef<Customer>[] = [
  {
    accessorKey: "first_name",
    header: "Vorname",
  },
  {
    accessorKey: "last_name",
    header: "Nachname",
  },
  {
    accessorKey: "telephone",
    header: "Telefon",
    cell: ({ row }) => {
      const phoneNumber: string = row.getValue("telephone");
      return formatPhoneNumber(phoneNumber);
    },
  },
  {
    accessorKey: "emergency_contact",
    header: "Notfallkontakt",
    cell: ({ row }) => {
      const phoneNumber: string = row.getValue("emergency_contact");
      return formatPhoneNumber(phoneNumber);
    },
  },
  {
    accessorKey: "mobility_aid",
    header: "Mobilitätshilfe",
    cell: ({ row }) => {
      const mobilityAid: "none" | "wheelchair" | "walker" =
        row.getValue("mobility_aid");
      const mobilityAidString = {
        none: "keine",
        walker: "Gehhilfe",
        wheelchair: "Rollstuhl",
      };
      return mobilityAidString[mobilityAid];
    },
  },
  {
    accessorKey: "is_member",
    header: "Mitglied",
    cell: ({ row }) => {
      const isMember: boolean = row.getValue("is_member");
      return isMember ? "✅" : "❌";
    },
  },
  {
    id: "actions",
    enableHiding: false,
    cell: ({ row }) => {
      const customer = row.original;

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8">
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => deleteCustomerAction(customer.id)}>
              Löschen
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
];
