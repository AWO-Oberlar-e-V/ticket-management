import { FormControl, FormField, FormItem } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useFormContext } from "react-hook-form";

const TimePicker = () => {
  const form = useFormContext();
  return (
    <FormField
      control={form.control}
      name="time"
      render={({ field }) => (
        <FormItem className="flex-1">
          <FormControl>
            <Input
              type="time"
              id="time-picker"
              step="60"
              value={field.value}
              onChange={field.onChange}
            />
          </FormControl>
        </FormItem>
      )}
    />
  );
};

export default TimePicker;
