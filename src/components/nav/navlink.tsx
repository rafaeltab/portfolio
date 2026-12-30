import { usePathname } from "next/navigation";

export function NavLink(props: { href: string; title: string }) {
  const pathname = usePathname();

  if (pathname.startsWith(props.href)) {
    return (
      <a href={props.href} className="text-black dark:text-white">
        {props.title}
      </a>
    );
  } else {
    return (
      <a href={props.href} className="text-neutral-500 dark:text-neutral-400">
        {props.title}
      </a>
    );
  }
}
