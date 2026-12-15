import Link from "next/link";

/** The visible breadcrumb trail. The last item is the current page, so it has no href. */
export function Breadcrumbs({ items }: { items: { name: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-x-2">
        {items.map((item, i) => (
          <li key={i} className="flex min-w-0 items-center gap-x-2">
            {i > 0 && (
              <span aria-hidden="true" className="text-subtle">
                /
              </span>
            )}
            {item.href ? (
              <Link href={item.href} className="hover:text-foreground">
                {item.name}
              </Link>
            ) : (
              <span aria-current="page" className="min-w-0 break-words text-foreground">
                {item.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
