import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";

function RadioGroup(props: RadioGroupPrimitive.Props) {
  return <RadioGroupPrimitive data-slot="radio-group" {...props} />;
}

/** One choice, drawn whole by its caller: the tile itself is the radio. */
function RadioGroupItem(props: RadioPrimitive.Root.Props) {
  return <RadioPrimitive.Root data-slot="radio-group-item" {...props} />;
}

export { RadioGroup, RadioGroupItem };
