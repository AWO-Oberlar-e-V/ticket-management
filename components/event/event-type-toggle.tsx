import { Bus, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Choice between bus tour and any other event, as two large buttons. */
export function EventTypeToggle({
  isBus,
  onChange,
  busDisabled = false,
}: {
  isBus: boolean;
  onChange: (bus: boolean) => void;
  busDisabled?: boolean;
}) {
  const options = [
    { bus: true, label: "Bustour", Icon: Bus, disabled: busDisabled },
    { bus: false, label: "Andere Veranstaltung", Icon: CalendarDays, disabled: false },
  ];

  return (
    <fieldset className="mb-6">
      <legend className="sr-only">Art der Veranstaltung</legend>
      <div className="grid grid-cols-2 gap-3">
        {options.map(({ bus, label, Icon, disabled }) => (
          <Button
            key={label}
            type="button"
            variant={isBus === bus ? "default" : "outline"}
            aria-pressed={isBus === bus}
            disabled={disabled}
            onClick={() => onChange(bus)}
            className="h-24 flex-col gap-2 whitespace-normal"
          >
            <Icon className="size-8" />
            {label}
          </Button>
        ))}
      </div>
      {busDisabled && (
        <p className="mt-2 text-sm text-muted-foreground">
          Bustour ist nicht wählbar, weil mindestens ein Kunde mehrere Karten hat.
        </p>
      )}
    </fieldset>
  );
}
