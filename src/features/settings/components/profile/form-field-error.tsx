interface FormFieldErrorProps {
  /** Referenced by the input's `aria-describedby`. */
  id: string;
  text?: string;
}

/** Inline validation message under a profile or security field. */
const FormFieldError = ({ id, text }: FormFieldErrorProps) =>
  text ? (
    <p id={id} role="alert" className="text-xs text-destructive">
      {text}
    </p>
  ) : null;

export default FormFieldError;
