import type { MDXComponents } from "mdx/types";
import Image, { type ImageProps } from "next/image";
import Link from "next/link";

/** Replacements for the HTML elements that Markdown syntax produces. */
export const mdxComponents: MDXComponents = {
  a: ({ href = "", ...props }) => <Link href={href} {...props} />,
  // Fumadocs MDX turns Markdown images into static imports with dimensions.
  img: ({ alt = "", ...props }) => (
    <Image alt={alt} {...(props as Omit<ImageProps, "alt">)} />
  ),
};
