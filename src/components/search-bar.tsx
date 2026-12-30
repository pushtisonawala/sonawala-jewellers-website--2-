import Form from "next/form";
import { Icon } from "./icon";
import { cx } from "./ui";

export function SearchBar({ className }: { className?: string }) {
  return (
    <Form action="/collections" role="search" className={cx("flex w-full items-center rounded-full border border-line bg-low px-4 py-2 focus-within:border-primary focus-within:bg-bright", className)}>
      <input name="q" type="search" required maxLength={200} aria-label="Search jewellery" placeholder="Search 22K Gold, Kundan, 925 Silver..." className="w-full border-0 bg-transparent p-0 text-body-md placeholder:text-muted focus:ring-0" />
      <button type="submit" aria-label="Submit search" className="text-primary hover:text-primary-soft"><Icon name="search" size={18} /></button>
    </Form>
  );
}
