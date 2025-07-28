import { Button } from "@/components/ui/button";
import { Minus, Plus } from "lucide-react";

export default function TicketQuantityControls() {
  return (
    <div className="flex gap-2">
      <Button variant="outline" className="flex-1">
        <Minus className="size-4" />
      </Button>
      <Button variant="outline" className="flex-1">
        <Plus className="size-4" />
      </Button>
    </div>
  );
}
