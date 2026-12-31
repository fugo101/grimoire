import { Skeleton } from "@/components/ui/skeleton";

/** Opens a list: its name and how many it holds. */
export function SectionHeading({
  title,
  count,
  children,
}: {
  title: string;
  /** `null` until it is known. */
  count?: number | null;
  /** What can be done to the whole list, at the end of the line. */
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-3.5 flex flex-wrap items-center gap-2">
      <h2>{title}</h2>
      {count !== undefined && (
        <span className="text-small text-muted-foreground">
          {count ?? <Skeleton className="w-[1.2em]" />}
        </span>
      )}
      {children && <div className="ml-auto">{children}</div>}
    </div>
  );
}
