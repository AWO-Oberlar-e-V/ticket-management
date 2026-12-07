import { notFound } from "next/navigation";
import { UsersAdmin } from "@/components/users/users-admin";
import { listUsers } from "@/lib/actions/users";
import { getSession, isAdmin } from "@/lib/auth";
import { toRole } from "@/lib/roles";

export default async function Page() {
  if (!(await isAdmin())) notFound();

  const session = await getSession();
  const result = await listUsers();
  if (!result.success) {
    return <p className="text-sm text-red-600">{result.error}</p>;
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Benutzer</h1>
      <UsersAdmin initialUsers={result.users} viewerRole={toRole(session?.user.role)} />
    </div>
  );
}
