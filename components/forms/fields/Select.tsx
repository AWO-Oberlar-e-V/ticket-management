import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useFormContext } from "react-hook-form";

interface FormSelectProps {
  name: string;
  label?: string;
  className?: string;
}

const FormSelect = ({ name, label, className }: FormSelectProps) => {
  const form = useFormContext();
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          {label && <FormLabel>{label}</FormLabel>}
          <Select
            onValueChange={field.onChange}
            defaultValue={field.value}
            name="mobility_aid"
          >
            <FormControl>
              <SelectTrigger className={cn([className, "w-[180px]"])}>
                <SelectValue placeholder="Wähle eine Option" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem value="none">Keine</SelectItem>
              <SelectItem value="wheelchair">Rollstuhl</SelectItem>
              <SelectItem value="walker">Gehhilfe</SelectItem>
            </SelectContent>
          </Select>
        </FormItem>
      )}
    />
  );
};

export default FormSelect;
