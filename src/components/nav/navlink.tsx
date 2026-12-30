import { usePathname } from "next/navigation";

export function NavLink(props: { href: string; title: string }) {
  const pathname = usePathname();

  if (pathname.startsWith(props.href)) {
    return (
      <a
        href={props.href}
        className={
          props.href === "/blog"
            ? "text-neutral-950 dark:text-neutral-50 underline decoration-2 decoration-red-500 dark:decoration-red-400 underline-offset-[6px]"
            : "text-blue-500"
        }
      >
        {props.title}
      </a>
    );
  } else {
    return <a href={props.href}>{props.title}</a>;
  }
}
