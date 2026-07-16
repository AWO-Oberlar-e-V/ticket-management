"use client";

import { useSignIn } from "@clerk/nextjs";
import { isClerkAPIResponseError } from "@clerk/nextjs/errors";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

// Validation schema
const signInSchema = z.object({
	email: z.string().email("Ungültige Email-Adresse"),
	password: z.string().min(1, "Passwort ist erforderlich"),
});

type SignInFormData = z.infer<typeof signInSchema>;

const mfaSchema = z.object({
	code: z.string().min(1, "Code ist erforderlich"),
});

type MfaFormData = z.infer<typeof mfaSchema>;

export default function Page() {
	const { isLoaded, signIn, setActive } = useSignIn();
	const router = useRouter();
	const [step, setStep] = useState<"credentials" | "mfa">("credentials");
	const [useBackupCode, setUseBackupCode] = useState(false);
	const [mfaStrategy, setMfaStrategy] = useState<"email_code" | "phone_code" | "totp">("totp");
	const [mfaIdentifier, setMfaIdentifier] = useState<string | null>(null);

	const signInForm = useForm<SignInFormData>({
		resolver: zodResolver(signInSchema),
		defaultValues: {
			email: "",
			password: "",
		},
	});

	const mfaForm = useForm<MfaFormData>({
		resolver: zodResolver(mfaSchema),
		defaultValues: {
			code: "",
		},
	});

	// Handle submission of the second-factor (MFA) form
	const handleMfaSubmit = async (data: MfaFormData) => {
		if (!isLoaded) return;

		try {
			const signInAttempt = await signIn.attemptSecondFactor({
				strategy: useBackupCode ? "backup_code" : mfaStrategy,
				code: data.code,
			});

			if (signInAttempt.status === "complete") {
				await setActive({
					session: signInAttempt.createdSessionId,
				});

				router.push("/");
			} else {
				console.error("Sign-in attempt not complete:", signInAttempt);
				console.error("Sign-in attempt status:", signInAttempt.status);
			}
		} catch (err) {
			if (isClerkAPIResponseError(err)) {
				mfaForm.setError("code", {
					type: "manual",
					message: "Der Code ist ungültig. Bitte versuche es erneut.",
				});
			} else {
				console.error(JSON.stringify(err, null, 2));
			}
		}
	};

	// Handle submission of the sign-in form
	const handleSubmit = async (data: SignInFormData) => {
		if (!isLoaded) return;

		try {
			// Attempt to sign in with the email and password provided
			const signInAttempt = await signIn.create({
				identifier: data.email,
				password: data.password,
			});

			// If sign-in was successful, set the session to active
			if (signInAttempt.status === "complete") {
				await setActive({
					session: signInAttempt.createdSessionId,
				});

				// Redirect to home page
				router.push("/");
			} else if (signInAttempt.status === "needs_second_factor") {
				// Pick the second factor the account supports and, for code-based
				// factors, trigger sending the code before showing the input
				const factors = signInAttempt.supportedSecondFactors ?? [];
				const emailFactor = factors.find((f) => f.strategy === "email_code");
				const phoneFactor = factors.find((f) => f.strategy === "phone_code");

				if (emailFactor) {
					await signIn.prepareSecondFactor({
						strategy: "email_code",
						emailAddressId: emailFactor.emailAddressId,
					});
					setMfaStrategy("email_code");
					setMfaIdentifier(emailFactor.safeIdentifier);
				} else if (phoneFactor) {
					await signIn.prepareSecondFactor({
						strategy: "phone_code",
						phoneNumberId: phoneFactor.phoneNumberId,
					});
					setMfaStrategy("phone_code");
					setMfaIdentifier(phoneFactor.safeIdentifier);
				} else {
					setMfaStrategy("totp");
					setMfaIdentifier(null);
				}
				setStep("mfa");
			} else {
				console.error("Sign-in attempt not complete:", signInAttempt);
				console.error("Sign-in attempt status:", signInAttempt.status);
			}
		} catch (err) {
			console.error(JSON.stringify(err, null, 2));
			// Handle Clerk errors
			if (isClerkAPIResponseError(err)) {
				err.errors.forEach((error) => {
					if (error.meta?.paramName) {
						const fieldName = error.meta.paramName === "identifier" ? "email" : error.meta.paramName;
						signInForm.setError(fieldName as keyof SignInFormData, {
							type: "manual",
							message: fieldName === "email" ? "Email oder Passwort ist ungültig" : error.longMessage || error.message,
						});
						signInForm.setError("email", {
							type: "manual",
							message: error.longMessage || error.message,
						});
					}
				});
			}
		}
	};

	if (step === "mfa") {
		return (
			// key forces a fresh mount when switching steps — React must not reuse
			// the credentials form's Controller/input for the MFA form
			<div key="mfa" className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
				<Card className="w-full max-w-md">
					<CardHeader>
						<div className="flex items-center gap-x-4 mb-4">
							<Image src="/logo.svg" alt="AWO Logo" width={100} height={100} />
							<h1 className="text-2xl font-bold">Troisdorf Oberlar</h1>
						</div>
						<CardTitle>Zwei-Faktor-Authentifizierung</CardTitle>
						<CardDescription>
							{useBackupCode
								? "Gib einen deiner Backup-Codes ein"
								: mfaStrategy === "email_code"
									? `Gib den Code ein, den wir an ${mfaIdentifier ?? "deine Email"} gesendet haben`
									: mfaStrategy === "phone_code"
										? `Gib den Code ein, den wir an ${mfaIdentifier ?? "deine Telefonnummer"} gesendet haben`
										: "Gib den Code aus deiner Authenticator-App ein"}
						</CardDescription>
					</CardHeader>
					<CardContent>
						<form onSubmit={mfaForm.handleSubmit(handleMfaSubmit)}>
							<FieldGroup>
								<Controller
									name="code"
									control={mfaForm.control}
									render={({ field, fieldState }) => (
										<Field data-invalid={fieldState.invalid}>
											<FieldLabel htmlFor="code">{useBackupCode ? "Backup-Code" : "Code"}</FieldLabel>
											<Input
												{...field}
												id="code"
												type="text"
												inputMode="numeric"
												autoComplete="one-time-code"
												autoFocus
												aria-invalid={fieldState.invalid}
											/>
											{fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
										</Field>
									)}
								/>
								<FieldGroup>
									<Button type="submit" className="w-full" disabled={mfaForm.formState.isSubmitting}>
										{mfaForm.formState.isSubmitting ? "Wird überprüft..." : "Bestätigen"}
									</Button>
									<Button
										type="button"
										variant="ghost"
										className="w-full"
										onClick={() => {
											setUseBackupCode(!useBackupCode);
											mfaForm.reset();
										}}
									>
										{useBackupCode ? "Authenticator-Code verwenden" : "Backup-Code verwenden"}
									</Button>
								</FieldGroup>
							</FieldGroup>
						</form>
					</CardContent>
				</Card>
			</div>
		);
	}

	return (
		<div key="credentials" className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
			<Card className="w-full max-w-md">
				<CardHeader>
					<div className="flex items-center gap-x-4 mb-4">
						<Image src="/logo.svg" alt="AWO Logo" width={100} height={100} />
						<h1 className="text-2xl font-bold">Troisdorf Oberlar</h1>
					</div>
					<CardTitle>Anmelden</CardTitle>
					<CardDescription>Gib deine Anmeldedaten ein, um dich anzumelden</CardDescription>
				</CardHeader>
				<CardContent>
					<form onSubmit={signInForm.handleSubmit(handleSubmit)}>
						<FieldGroup>
							<Controller
								name="email"
								control={signInForm.control}
								render={({ field, fieldState }) => (
									<Field data-invalid={fieldState.invalid}>
										<FieldLabel htmlFor="email">Email</FieldLabel>
										<Input {...field} id="email" type="email" placeholder="" aria-invalid={fieldState.invalid} />
										{fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
									</Field>
								)}
							/>
							<Controller
								name="password"
								control={signInForm.control}
								render={({ field, fieldState }) => (
									<Field data-invalid={fieldState.invalid}>
										<FieldLabel htmlFor="password">Passwort</FieldLabel>
										<Input {...field} id="password" type="password" aria-invalid={fieldState.invalid} />
										{fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
									</Field>
								)}
							/>
							<FieldGroup>
								<Button type="submit" className="w-full" disabled={signInForm.formState.isSubmitting}>
									{signInForm.formState.isSubmitting ? "Wird angemeldet..." : "Anmelden"}
								</Button>
							</FieldGroup>
						</FieldGroup>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
