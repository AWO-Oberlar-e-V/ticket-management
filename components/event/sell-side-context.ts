"use client";

import { createContext } from "react";

/**
 * Lets a customer window opened from the ticket sale sit next to it instead of
 * on top. `enabled` is only true inside the sale dialog.
 */
export const SellSideContext = createContext<{
  enabled: boolean;
  setCustomerOpen: (open: boolean) => void;
}>({ enabled: false, setCustomerOpen: () => {} });
