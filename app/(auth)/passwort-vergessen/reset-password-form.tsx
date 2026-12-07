"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

type Step = "email" | "code" | "done";

export function ResetPasswordForm({ mailConfigured }: { mailConfigured: boolean }) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const requestCode = async () => {
    setError(null);
    setBusy(true);
    const result = await authClient.emailOtp.requestPasswordReset({ email: email.trim() });
    setBusy(false);
    if (result.error) {
      setError(
        result.error.status === 429
          ? "Zu viele Versuche. Bitte warte einige Minuten."
          : "Bitte prüfe die E-Mail-Adresse.",
      );
      return;
    }
    setStep("code");
  };

  const resetPassword = async () => {
    setError(null);
    if (password.length < 8) {
      setError("Das Passwort muss mindestens 8 Zeichen lang sein.");
      return;
    }
    if (password !== confirm) {
      setError("Die Passwörter stimmen nicht überein.");
      return;
    }
    setBusy(true);
    const result = await authClient.emailOtp.resetPassword({
      email: email.trim(),
      otp: code.trim(),
      password,
    });
    setBusy(false);
    if (result.error) {
      setError(
        result.error.status === 429
          ? "Zu viele Versuche. Bitte warte einige Minuten."
          : "Der Code ist falsch oder abgelaufen. Fordere bei Bedarf einen neuen an.",
      );
      return;
    }
    setStep("done");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-x-4 mb-4">
            <Image src="/logo.svg" alt="AWO Logo" width={100} height={100} />
            <h1 className="text-2xl font-bold">Troisdorf Oberlar</h1>
          </div>
          <CardTitle>Passwort zurücksetzen</CardTitle>
          <CardDescription>
            {step === "email" && "Du bekommst einen Einmalcode an deine E-Mail-Adresse."}
            {step === "code" &&
              "Wenn es ein Konto mit dieser Adresse gibt, ist der Code unterwegs. Er gilt 10 Minuten."}
            {step === "done" && "Dein Passwort wurde geändert."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!mailConfigured ? (
            <p className="text-sm">
              Der E-Mail-Versand ist noch nicht eingerichtet. Bitte lass dein Passwort von einem Admin
              zurücksetzen.
            </p>
          ) : step === "email" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void requestCode();
              }}
            >
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="email">E-Mail-Adresse</FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </Field>
                {error && <FieldError>{error}</FieldError>}
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? "Wird gesendet..." : "Code senden"}
                </Button>
              </FieldGroup>
            </form>
          ) : step === "code" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void resetPassword();
              }}
            >
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="code">Einmalcode</FieldLabel>
                  <Input
                    id="code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="password">Neues Passwort</FieldLabel>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="confirm">Neues Passwort bestätigen</FieldLabel>
                  <Input
                    id="confirm"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </Field>
                {error && <FieldError>{error}</FieldError>}
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? "Wird gespeichert..." : "Passwort speichern"}
                </Button>
                <Button type="button" variant="outline" disabled={busy} onClick={() => void requestCode()}>
                  Neuen Code senden
                </Button>
              </FieldGroup>
            </form>
          ) : null}
          <p className="mt-4 text-center text-sm">
            <Link href="/sign-in" className="underline">
              Zur Anmeldung
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
