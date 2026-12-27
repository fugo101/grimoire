/** What a list says while it has nothing to show. */
export function EmptyNote({ title, text }: { title: string; text: string }) {
  return (
    <div className="border-t px-4 py-8 text-center text-balance">
      <h2 className="text-xl">{title}</h2>
      <p className="mt-2 text-muted-foreground">{text}</p>
    </div>
  );
}
