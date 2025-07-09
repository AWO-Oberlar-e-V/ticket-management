"use client";

import {
  createCustomerAction,
  getAllCustomersAction,
} from "@/actions/customer";
import { customerColumns } from "@/components/events/columns";
import EventsTable from "@/components/events/EventsTable";
import { Customer } from "@/prisma/generated";
import { useEffect, useState } from "react";

const HomePage = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    const fetchCustomers = async () => {
      const customers = await getAllCustomersAction();

      if (!customers) return;

      setCustomers(customers);
    };

    fetchCustomers();
  }, []);

  return (
    <div className="mx-auto container">
      <button
        className="button mb-8 ml-auto block"
        onClick={createCustomerAction}
      >
        Kunde erstellen
      </button>
      <EventsTable columns={customerColumns} data={customers} />
    </div>
  );
};

export default HomePage;
