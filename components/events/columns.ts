import { Customer } from "@/prisma/generated";
import { formatPhoneNumber } from "@/utils/formatPhoneNumber";
import { ColumnDef } from "@tanstack/react-table";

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
];
