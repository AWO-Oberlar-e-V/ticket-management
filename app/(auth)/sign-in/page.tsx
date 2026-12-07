"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

const signInSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Bitte E-Mail oder Benutzername eingeben"),
  password: z.string().min(1, "Passwort ist erforderlich"),
});

type SignInFormData = z.infer<typeof signInSchema>;

/** Only same-site relative paths, so the redirect cannot send people elsewhere. */
function safeRedirect(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}

export default function Page() {
  const form = useForm<SignInFormData>({
    resolver: zodResolver(signInSchema),
    defaultValues: { identifier: "", password: "" },
  });

  const handleSubmit = async (data: SignInFormData) => {
    form.clearErrors("root");
    const identifier = data.identifier.trim();
    const result = identifier.includes("@")
      ? await authClient.signIn.email({
          email: identifier,
          password: data.password,
        })
      : await authClient.signIn.username({
          username: identifier,
          password: data.password,
        });

    if (result.error) {
      const rateLimited = result.error.status === 429;
      form.setError("root", {
        type: "manual",
        message: rateLimited
          ? "Zu viele Anmeldeversuche. Bitte warte einige Minuten."
          : "Anmeldung fehlgeschlagen. Bitte prüfe E-Mail oder Benutzername und Passwort.",
      });
      return;
    }

    // Hard navigation so no stale client state from a previous session survives.
    const redirect = safeRedirect(
      new URLSearchParams(window.location.search).get("redirect"),
    );
    window.location.assign(redirect);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-x-4 mb-4">
            <Image src="/logo.svg" alt="AWO Logo" width={100} height={100} />
            <h1 className="text-2xl font-bold">Troisdorf Oberlar</h1>
          </div>
          <CardTitle>Anmelden</CardTitle>
          <CardDescription>
            Gib deine E-Mail-Adresse oder deinen Benutzernamen und dein Passwort
            ein.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(handleSubmit)}>
            <FieldGroup>
              <Controller
                name="identifier"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="identifier">
                      E-Mail oder Benutzername
                    </FieldLabel>
                    <Input
                      {...field}
                      id="identifier"
                      type="text"
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.error && (
                      <FieldError>{fieldState.error.message}</FieldError>
                    )}
                  </Field>
                )}
              />
              <Controller
                name="password"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="password">Passwort</FieldLabel>
                    <Input
                      {...field}
                      id="password"
                      type="password"
                      autoComplete="current-password"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.error && (
                      <FieldError>{fieldState.error.message}</FieldError>
                    )}
                  </Field>
                )}
              />
              {form.formState.errors.root && (
                <FieldError>{form.formState.errors.root.message}</FieldError>
              )}
              <FieldGroup>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={form.formState.isSubmitting}
                >
                  {form.formState.isSubmitting
                    ? "Wird angemeldet..."
                    : "Anmelden"}
                </Button>
              </FieldGroup>
            </FieldGroup>
          </form>
          <p className="mt-4 text-center text-sm">
            <Link href="/passwort-vergessen" className="underline">
              Passwort vergessen?
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
