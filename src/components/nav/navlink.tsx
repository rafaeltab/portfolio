import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink(props: { href: string; title: string }) {
  const pathname = usePathname();
  const isActive = pathname.startsWith(props.href);

  return (
    <Link
      href={props.href}
      className={
        isActive
          ? "text-black dark:text-white"
          : "text-neutral-500 dark:text-neutral-400"
      }
    >
      {props.title}
    </Link>
  );
}
