import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// Single place to read the palette. The same values are defined as tokens in
// app/globals.css (brand-* colors, primary, secondary and destructive).
const PALETTE = [
  { name: "Primär", hex: "#E2001A", className: "bg-brand-primary", usage: "Primär-Buttons, Akzente" },
  { name: "Rückgabe", hex: "#FECD1B", className: "bg-brand-yellow", usage: "Status Rückgabe, ausstehende Rückerstattung" },
  { name: "Verkauft / Aktiv", hex: "#009EE0", className: "bg-brand-blue", usage: "Status Aktiv, verkaufte Plätze" },
  { name: "Grün", hex: "#79B530", className: "bg-brand-green", usage: "Bezahlt, abgeschlossen" },
  { name: "Fehler / Reserviert / Löschen", hex: "#EC7405", className: "bg-brand-orange", usage: "Reserviert, Löschen, Fehler" },
  { name: "Sekundär", hex: "#FFFFFF", className: "bg-white border", usage: "Sekundär-Buttons (schwarze Schrift)" },
];

export default function ThemeDesignerPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Theme-Designer</h1>
        <p className="text-muted-foreground">Farben und Komponenten der Anwendung</p>
      </div>

      <section className="rounded-md border p-4 space-y-4">
        <h2 className="text-lg font-semibold">Farben</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {PALETTE.map((color) => (
            <div key={color.hex} className="flex items-center gap-3 rounded-md border p-3">
              <span className={`h-10 w-10 shrink-0 rounded-md ${color.className}`} aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-medium">{color.name}</p>
                <p className="font-mono text-sm">{color.hex}</p>
                <p className="text-xs text-muted-foreground">{color.usage}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-md border p-4 space-y-4">
        <h2 className="text-lg font-semibold">Buttons</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primär</Button>
          <Button variant="secondary">Sekundär</Button>
          <Button variant="destructive">Löschen</Button>
          <Button disabled>Deaktiviert</Button>
        </div>
      </section>

      <section className="rounded-md border p-4 space-y-4">
        <h2 className="text-lg font-semibold">Status</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="bg-brand-blue text-white hover:bg-brand-blue">Aktiv</Badge>
          <Badge className="bg-brand-yellow text-black hover:bg-brand-yellow">Rückgabe</Badge>
          <Badge className="bg-brand-green text-black hover:bg-brand-green">Bezahlt</Badge>
          <Badge className="bg-brand-orange text-white hover:bg-brand-orange">Reserviert</Badge>
          <Badge variant="destructive">Gelöscht</Badge>
        </div>
      </section>
    </div>
  );
}
