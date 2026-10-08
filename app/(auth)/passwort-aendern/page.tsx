"use client";

import { useAuth, useUser } from "@clerk/nextjs";
import { isClerkAPIResponseError } from "@clerk/nextjs/errors";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { Controller, useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { completePasswordChange } from "@/lib/actions/account";

const changePasswordSchema = z
	.object({
		currentPassword: z.string().min(1, "Aktuelles Passwort ist erforderlich"),
		newPassword: z.string().min(8, "Das Passwort muss mindestens 8 Zeichen lang sein"),
		confirmPassword: z.string().min(1, "Bitte bestätige das neue Passwort"),
	})
	.refine((data) => data.newPassword === data.confirmPassword, {
		message: "Die Passwörter stimmen nicht überein",
		path: ["confirmPassword"],
	})
	// The point of the gate is that the password the admin handed out does not
	// survive, so keeping it is not an option.
	.refine((data) => data.newPassword !== data.currentPassword, {
		message: "Das neue Passwort muss sich vom aktuellen unterscheiden",
		path: ["newPassword"],
	});

type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

export default function Page() {
	const { user } = useUser();
	const { getToken } = useAuth();

	const form = useForm<ChangePasswordFormData>({
		resolver: zodResolver(changePasswordSchema),
		defaultValues: {
			currentPassword: "",
			newPassword: "",
			confirmPassword: "",
		},
	});

	const handleSubmit = async (data: ChangePasswordFormData) => {
		if (!user) return;

		// Runs client-side straight against Clerk: the password never reaches our
		// server, where Next.js would log it as a server action argument in dev.
		try {
			await user.updatePassword({
				currentPassword: data.currentPassword,
				newPassword: data.newPassword,
				signOutOfOtherSessions: true,
			});
		} catch (error) {
			if (isClerkAPIResponseError(error)) {
				const first = error.errors[0];
				const field = first?.code === "form_password_incorrect" ? "currentPassword" : "newPassword";
				form.setError(field, {
					type: "manual",
					message:
						first?.code === "form_password_incorrect"
							? "Das aktuelle Passwort ist nicht korrekt."
							: first?.longMessage || first?.message || "Passwort konnte nicht gesetzt werden.",
				});
				return;
			}
			console.error("Failed to update password:", error);
			form.setError("currentPassword", { type: "manual", message: "Passwort konnte nicht gesetzt werden. Bitte versuche es erneut." });
			return;
		}

		const result = await completePasswordChange();
		if (!result.success) {
			form.setError("currentPassword", { type: "manual", message: result.error ?? "Unbekannter Fehler." });
			return;
		}

		// The session token only picks up the cleared flag every ~60s on its own.
		// Force a refresh, otherwise the middleware bounces us straight back here.
		await user.reload();
		await getToken({ skipCache: true });

		// Hard navigation: the client router cache may still hold the earlier
		// "/" -> "/passwort-aendern" redirect, so router.push can bounce back.
		window.location.assign("/");
	};

	return (
		<div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
			<Card className="w-full max-w-md">
				<CardHeader>
					<div className="flex items-center gap-x-4 mb-4">
						<Image src="/logo.svg" alt="AWO Logo" width={100} height={100} />
						<h1 className="text-2xl font-bold">Troisdorf Oberlar</h1>
					</div>
					<CardTitle>Neues Passwort festlegen</CardTitle>
					<CardDescription>Bevor du loslegen kannst, vergib bitte ein eigenes Passwort.</CardDescription>
				</CardHeader>
				<CardContent>
					<form onSubmit={form.handleSubmit(handleSubmit)}>
						<FieldGroup>
							<Controller
								name="currentPassword"
								control={form.control}
								render={({ field, fieldState }) => (
									<Field data-invalid={fieldState.invalid}>
										<FieldLabel htmlFor="currentPassword">Aktuelles Passwort</FieldLabel>
										<Input
											{...field}
											id="currentPassword"
											type="password"
											autoComplete="current-password"
											aria-invalid={fieldState.invalid}
										/>
										{fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
									</Field>
								)}
							/>
							<Controller
								name="newPassword"
								control={form.control}
								render={({ field, fieldState }) => (
									<Field data-invalid={fieldState.invalid}>
										<FieldLabel htmlFor="newPassword">Neues Passwort</FieldLabel>
										<Input {...field} id="newPassword" type="password" autoComplete="new-password" aria-invalid={fieldState.invalid} />
										{fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
									</Field>
								)}
							/>
							<Controller
								name="confirmPassword"
								control={form.control}
								render={({ field, fieldState }) => (
									<Field data-invalid={fieldState.invalid}>
										<FieldLabel htmlFor="confirmPassword">Neues Passwort bestätigen</FieldLabel>
										<Input
											{...field}
											id="confirmPassword"
											type="password"
											autoComplete="new-password"
											aria-invalid={fieldState.invalid}
										/>
										{fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
									</Field>
								)}
							/>
							<FieldGroup>
								<Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
									{form.formState.isSubmitting ? "Wird gespeichert..." : "Passwort speichern"}
								</Button>
							</FieldGroup>
						</FieldGroup>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
