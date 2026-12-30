import Form from "next/form";
import { Icon } from "./icon";
import { cx } from "./ui";

export function SearchBar({ className, autoFocus, onSubmit }: { className?: string; autoFocus?: boolean; onSubmit?: () => void }) {
  return (
    <Form action="/collections" role="search" onSubmit={onSubmit} className={cx("flex w-full items-center gap-2 rounded-md bg-low px-3 focus-within:ring-1 focus-within:ring-primary", className)}>
      <Icon name="search" size={20} className="text-muted" />
      <input name="q" type="search" required autoFocus={autoFocus} maxLength={200} aria-label="Search jewellery" placeholder="Search jhumkas, rings, silver" className="h-11 w-full border-0 bg-transparent p-0 text-body-md placeholder:text-muted focus:ring-0" />
      <button type="submit" className="sr-only">Search</button>
    </Form>
  );
}
