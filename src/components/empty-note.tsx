/** What a list says while it has nothing to show, and what to do about it. */
export function EmptyNote({
  title,
  text,
  children,
}: {
  title: string;
  text?: string;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <h2>{title}</h2>
      {text && <p className="mt-2 text-muted-foreground">{text}</p>}
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}
