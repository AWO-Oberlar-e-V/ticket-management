"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  createUser,
  deleteUser,
  listUsers,
  resetPassword,
  setBanned,
  type UserInput,
  type UserRow,
  updateUser,
} from "@/lib/actions/users";
import { canManageRole, ROLE_LABELS, ROLES, type Role, toRole } from "@/lib/roles";

const PLACEHOLDER_DOMAIN = "@intern.invalid";
const emptyForm: UserInput = {
  name: "",
  username: "",
  email: "",
  role: "user",
};

function formatDate(value: string | null) {
  if (!value) return "nie";
  return new Date(value).toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function shownEmail(email: string) {
  return email.endsWith(PLACEHOLDER_DOMAIN) ? "–" : email;
}

export function UsersAdmin({ initialUsers, viewerRole }: { initialUsers: UserRow[]; viewerRole: Role }) {
  const assignableRoles = ROLES.filter((role) => canManageRole(viewerRole, role));
  const [users, setUsers] = useState(initialUsers);
  const [editing, setEditing] = useState<{
    id: string | null;
    values: UserInput;
  } | null>(null);
  const [shownPassword, setShownPassword] = useState<{
    who: string;
    password: string;
  } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<UserRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const refresh = async () => {
    const result = await listUsers();
    if (result.success) setUsers(result.users);
  };

  const openCreate = () => {
    setError(null);
    setEditing({ id: null, values: { ...emptyForm } });
  };

  const openEdit = (user: UserRow) => {
    setError(null);
    setEditing({
      id: user.id,
      values: {
        name: user.name,
        username: user.username ?? "",
        email: user.email.endsWith(PLACEHOLDER_DOMAIN) ? "" : user.email,
        role: toRole(user.role),
      },
    });
  };

  const submitEdit = () => {
    if (!editing) return;
    const { id, values } = editing;
    startTransition(async () => {
      if (id === null) {
        const created = await createUser(values);
        if (!created.success) {
          setError(created.error);
          return;
        }
        setError(null);
        setEditing(null);
        setShownPassword({
          who: values.username,
          password: created.temporaryPassword,
        });
      } else {
        const updated = await updateUser(id, values);
        if (!updated.success) {
          setError(updated.error);
          return;
        }
        setError(null);
        setEditing(null);
        toast.success("Benutzer gespeichert.");
      }
      await refresh();
    });
  };

  // Runs a plain action and shows its error inline on failure.
  const run = (action: () => Promise<{ success: boolean; error?: string }>) => {
    startTransition(async () => {
      const result = await action();
      if (!result.success) {
        setError(result.error ?? "Unbekannter Fehler.");
        return;
      }
      setError(null);
      await refresh();
    });
  };

  const resetAndShow = (user: UserRow) => {
    startTransition(async () => {
      const result = await resetPassword(user.id);
      if (!result.success) {
        setError(result.error);
        return;
      }
      setError(null);
      setShownPassword({
        who: user.username ?? user.name,
        password: result.temporaryPassword,
      });
      await refresh();
    });
  };

  const update = (patch: Partial<UserInput>) => {
    if (editing)
      setEditing({ ...editing, values: { ...editing.values, ...patch } });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {users.length} {users.length === 1 ? "Konto" : "Konten"}
        </p>
        <Button onClick={openCreate}>Neuer Benutzer</Button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="overflow-x-auto rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Benutzername</TableHead>
              <TableHead>E-Mail</TableHead>
              <TableHead>Rolle</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Letzte Anmeldung</TableHead>
              <TableHead className="text-right">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.name}</TableCell>
                <TableCell>{user.username ?? "–"}</TableCell>
                <TableCell className="text-muted-foreground">
                  {shownEmail(user.email)}
                </TableCell>
                <TableCell>
                  <Badge variant={user.role === "user" ? "secondary" : "default"}>
                    {ROLE_LABELS[toRole(user.role)]}
                  </Badge>
                </TableCell>
                <TableCell className="space-x-1">
                  {user.banned && <Badge variant="destructive">Gesperrt</Badge>}
                  {user.mustChangePassword && (
                    <Badge variant="outline">Passwort ändern</Badge>
                  )}
                </TableCell>
                <TableCell>{formatDate(user.lastLogin)}</TableCell>
                <TableCell>
                  {canManageRole(viewerRole, user.role) && (
                  <div className="flex flex-wrap justify-end gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pending}
                      onClick={() => openEdit(user)}
                    >
                      Bearbeiten
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pending}
                      onClick={() => resetAndShow(user)}
                    >
                      Passwort zurücksetzen
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pending}
                      onClick={() =>
                        run(() => setBanned(user.id, !user.banned))
                      }
                    >
                      {user.banned ? "Entsperren" : "Sperren"}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={pending}
                      onClick={() => setConfirmDelete(user)}
                    >
                      Löschen
                    </Button>
                  </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Anlegen und Bearbeiten */}
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing?.id ? "Benutzer bearbeiten" : "Neuer Benutzer"}
            </DialogTitle>
            <DialogDescription>
              {editing?.id
                ? "Name, Benutzername, E-Mail und Rolle ändern. Das Passwort wird über „Passwort zurücksetzen“ geändert."
                : "Nach dem Anlegen erscheint ein einmaliges Passwort. Die Person muss es beim ersten Anmelden ändern."}
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <div className="space-y-3">
              <Field>
                <FieldLabel htmlFor="u-name">Name</FieldLabel>
                <Input
                  id="u-name"
                  value={editing.values.name}
                  onChange={(e) => update({ name: e.target.value })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="u-username">Benutzername</FieldLabel>
                <Input
                  id="u-username"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={editing.values.username}
                  onChange={(e) => update({ username: e.target.value })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="u-email">E-Mail (optional)</FieldLabel>
                <Input
                  id="u-email"
                  type="email"
                  value={editing.values.email ?? ""}
                  onChange={(e) => update({ email: e.target.value })}
                />
              </Field>
              <Field>
                <FieldLabel>Rolle</FieldLabel>
                <Select
                  value={editing.values.role}
                  onValueChange={(value) =>
                    update({ role: value as Role })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {assignableRoles.map((role) => (
                      <SelectItem key={role} value={role}>
                        {ROLE_LABELS[role]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              {error && <p className="text-sm text-red-600">{error}</p>}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Abbrechen
            </Button>
            <Button disabled={pending} onClick={submitEdit}>
              {pending ? "Speichern..." : "Speichern"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Einmaliges Passwort */}
      <Dialog
        open={shownPassword !== null}
        onOpenChange={(open) => !open && setShownPassword(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Einmaliges Passwort</DialogTitle>
            <DialogDescription>
              Für {shownPassword?.who}. Gib es persönlich weiter. Es wird nicht
              noch einmal angezeigt.
            </DialogDescription>
          </DialogHeader>
          <p className="rounded-md bg-gray-100 px-4 py-3 font-mono text-lg select-all">
            {shownPassword?.password}
          </p>
          <DialogFooter>
            <Button onClick={() => setShownPassword(null)}>Fertig</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Löschen */}
      <AlertDialog
        open={confirmDelete !== null}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Benutzer löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDelete?.name} wird endgültig gelöscht. Bereits erfasste
              Verkäufe behalten den Namen als Text. Das lässt sich nicht
              rückgängig machen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const target = confirmDelete;
                setConfirmDelete(null);
                if (target) run(() => deleteUser(target.id));
              }}
            >
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
