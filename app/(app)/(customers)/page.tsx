"use client";

import { getAllCustomersAction } from "@/actions/customer";
import { customerColumns } from "@/components/customers/columns";
import { Customer } from "@/prisma/generated";
import { useEffect, useState } from "react";
import CreateCustomerForm from "@/components/forms/createCustomerForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import DataTable from "@/components/Table";

const HomePage = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    const fetchCustomers = async () => {
      const customers = await getAllCustomersAction();

      if (!customers) return;

      setCustomers(customers);
      console.log(customers);
    };

    fetchCustomers();
  }, []);

  return (
    <div className="w-full">
      <Dialog>
        <DialogTrigger asChild>
          <Button className="block ml-auto mb-8">Kunde erstellen</Button>
        </DialogTrigger>
        <DialogContent>
          <CreateCustomerForm />
        </DialogContent>
      </Dialog>
      <DataTable columns={customerColumns} data={customers} />
    </div>
  );
};

export default HomePage;
