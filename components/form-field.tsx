"use client";

import type { ComponentProps } from "react";
import { Controller, type FieldPath, type FieldValues, type UseFormReturn } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type BaseFormFieldProps<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>> = {
	control: UseFormReturn<TFieldValues>["control"];
	name: TName;
	label: string;
	description?: string;
};

type InputFormFieldProps<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>> = BaseFormFieldProps<
	TFieldValues,
	TName
> & {
	type: "input";
	inputProps?: Omit<ComponentProps<typeof Input>, "name" | "id">;
};

type CheckboxFormFieldProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
> = BaseFormFieldProps<TFieldValues, TName> & {
	type: "checkbox";
	checkboxProps?: Omit<ComponentProps<typeof Checkbox>, "checked" | "onCheckedChange">;
};

type TextareaFormFieldProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
> = BaseFormFieldProps<TFieldValues, TName> & {
	type: "textarea";
	textareaProps?: Omit<ComponentProps<typeof Textarea>, "name" | "id">;
};

type SelectFormFieldProps<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>> = BaseFormFieldProps<
	TFieldValues,
	TName
> & {
	type: "select";
	selectOptions: Array<{ value: string; label: string }>;
	disabled?: boolean;
};

type FormFieldProps<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>> =
	| InputFormFieldProps<TFieldValues, TName>
	| CheckboxFormFieldProps<TFieldValues, TName>
	| TextareaFormFieldProps<TFieldValues, TName>
	| SelectFormFieldProps<TFieldValues, TName>;

export function FormField<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>>(
	props: FormFieldProps<TFieldValues, TName>,
) {
	const { control, name, label, description, type } = props;

	return (
		<Controller
			control={control}
			name={name}
			render={({ field, fieldState }) => (
				<Field data-invalid={fieldState.invalid}>
					{type === "checkbox" ? (
						<div className="flex items-center gap-2">
							<Checkbox
								{...(props as CheckboxFormFieldProps<TFieldValues, TName>).checkboxProps}
								id={field.name}
								checked={field.value}
								onCheckedChange={field.onChange}
								aria-invalid={fieldState.invalid}
							/>
							<FieldLabel htmlFor={field.name} className="mt-0!">
								{label}
							</FieldLabel>
						</div>
					) : type === "textarea" ? (
						<>
							<FieldLabel htmlFor={field.name}>{label}</FieldLabel>
							<Textarea
								{...field}
								{...(props as TextareaFormFieldProps<TFieldValues, TName>).textareaProps}
								id={field.name}
								aria-invalid={fieldState.invalid}
							/>
						</>
					) : type === "select" ? (
						<>
							<FieldLabel htmlFor={field.name}>{label}</FieldLabel>
							<Select
								onValueChange={field.onChange}
								defaultValue={field.value}
								disabled={(props as SelectFormFieldProps<TFieldValues, TName>).disabled}
							>
								<SelectTrigger id={field.name} aria-invalid={fieldState.invalid}>
									<SelectValue placeholder="Auswählen..." />
								</SelectTrigger>
								<SelectContent>
									{(props as SelectFormFieldProps<TFieldValues, TName>).selectOptions.map((option) => (
										<SelectItem key={option.value} value={option.value}>
											{option.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</>
					) : (
						<>
							<FieldLabel htmlFor={field.name}>{label}</FieldLabel>
							<Input
								{...field}
								{...(props as InputFormFieldProps<TFieldValues, TName>).inputProps}
								id={field.name}
								aria-invalid={fieldState.invalid}
							/>
						</>
					)}
					{description && <p className="text-sm text-muted-foreground">{description}</p>}
					<FieldError>{fieldState.error?.message}</FieldError>
				</Field>
			)}
		/>
	);
}
