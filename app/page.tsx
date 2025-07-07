"use client";

import { createCustomerAction } from "@/actions/customer";

const HomePage = () => {
  return (
    <div>
      <button onClick={createCustomerAction}>Create Customer</button>
    </div>
  );
};

export default HomePage;
