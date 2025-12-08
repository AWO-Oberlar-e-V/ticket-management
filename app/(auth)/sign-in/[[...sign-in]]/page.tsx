"use client";

import { useSignIn } from "@clerk/nextjs";
import { isClerkAPIResponseError } from "@clerk/nextjs/errors";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useRouter } from "next/navigation";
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

export default function Page() {
	const { isLoaded, signIn, setActive } = useSignIn();
	const router = useRouter();

	const signInForm = useForm<SignInFormData>({
		resolver: zodResolver(signInSchema),
		defaultValues: {
			email: "",
			password: "",
		},
	});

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

	return (
		<div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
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
