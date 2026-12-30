import type { MDXComponents } from "mdx/types";
import Image, { type ImageProps } from "next/image";
import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";

type HeadingTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

function createHeading(Tag: HeadingTag) {
  function Heading({
    id,
    className,
    children,
    ...props
  }: ComponentPropsWithoutRef<HeadingTag>) {
    if (!id) {
      return (
        <Tag className={className} {...props}>
          {children}
        </Tag>
      );
    }

    return (
      <Tag
        id={id}
        className={
          className
            ? `group scroll-mt-24 ${className}`
            : "group scroll-mt-24"
        }
        {...props}
      >
        <a
          href={`#${id}`}
          className="inline-flex items-center gap-2 text-inherit no-underline [font-weight:inherit]"
        >
          <span>{children}</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-3.5 shrink-0 text-neutral-400 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 dark:text-neutral-500"
            aria-hidden="true"
          >
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
        </a>
      </Tag>
    );
  }

  Heading.displayName = `Mdx${Tag.toUpperCase()}`;
  return Heading;
}

/** Replacements for the HTML elements that Markdown syntax produces. */
export const mdxComponents: MDXComponents = {
  a: ({ href = "", ...props }) => <Link href={href} {...props} />,
  // Fumadocs MDX turns Markdown images into static imports with dimensions.
  img: ({ alt = "", ...props }) => (
    <Image alt={alt} {...(props as Omit<ImageProps, "alt">)} />
  ),
  h1: createHeading("h1"),
  h2: createHeading("h2"),
  h3: createHeading("h3"),
  h4: createHeading("h4"),
  h5: createHeading("h5"),
  h6: createHeading("h6"),
};
