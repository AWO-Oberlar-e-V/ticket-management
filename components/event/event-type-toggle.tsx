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
    <fieldset className="mb-4">
      <legend className="sr-only">Art der Veranstaltung</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(({ bus, label, Icon, disabled }) => (
          <Button
            key={label}
            type="button"
            variant={isBus === bus ? "default" : "outline"}
            aria-pressed={isBus === bus}
            disabled={disabled}
            onClick={() => onChange(bus)}
            size="sm"
          >
            <Icon className="size-4" />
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
