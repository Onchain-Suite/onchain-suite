interface FieldErrorProps {
  text?: string;
}

const FieldError = ({ text }: FieldErrorProps) =>
  text ? <p className="text-xs text-destructive">{text}</p> : null;

export default FieldError;
