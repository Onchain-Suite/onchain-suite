interface RegionHeadingProps {
  title: string;
  description: string;
}

export function RegionHeading({ title, description }: RegionHeadingProps) {
  return (
    <div className="mb-4">
      <h2 className="text-sm font-medium text-foreground">{title}</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}
