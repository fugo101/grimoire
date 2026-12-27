/** Opens a ruled list: its name, how many it holds, and a double line. */
export function SectionHeading({
  title,
  count,
  children,
}: {
  title: string;
  count?: number;
  /** What can be done to the whole list, at the end of the line. */
  children?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-12 flex-wrap items-center gap-2.5 border-b-3 border-double pb-2">
      <h2 className="text-xl">{title}</h2>
      {count !== undefined && (
        <span className="text-base text-muted-foreground">{count}</span>
      )}
      {children && <div className="ml-auto">{children}</div>}
    </div>
  );
}
