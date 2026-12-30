import { BlogFlagGate } from "@/components/blog/blogFlagGate";
import { Container } from "@/components/container";

export default function BlogLayout({ children }: React.PropsWithChildren) {
  return (
    <Container>
      <div className="mx-auto max-w-3xl pt-28 pb-24 dark:text-neutral-200 text-neutral-900">
        <BlogFlagGate>{children}</BlogFlagGate>
      </div>
    </Container>
  );
}
