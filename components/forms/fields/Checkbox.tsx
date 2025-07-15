import { Checkbox } from "@/components/ui/checkbox";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import { useFormContext } from "react-hook-form";

interface FormCheckboxProps {
  name: string;
  label?: string;
}

const FormCheckbox = ({ name, label }: FormCheckboxProps) => {
  const form = useFormContext();
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex justify-between border border-input w-[180px] rounded-md px-4 py-2 shadow-xs">
          {label && <FormLabel className="flex-1">{label}</FormLabel>}
          <FormControl>
            <Checkbox
              checked={field.value}
              onCheckedChange={field.onChange}
              {...field}
            />
          </FormControl>
        </FormItem>
      )}
    />
  );
};

export default FormCheckbox;
