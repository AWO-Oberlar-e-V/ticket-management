import { isMailConfigured } from "@/lib/mail";
import { ResetPasswordForm } from "./reset-password-form";

// The mail settings are read at request time, not at build time.
export const dynamic = "force-dynamic";

export default function Page() {
  return <ResetPasswordForm mailConfigured={isMailConfigured()} />;
}
