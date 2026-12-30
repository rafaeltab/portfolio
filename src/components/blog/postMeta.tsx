import { Badge } from "@/components/badge";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

export function PostDate({
  date,
  readingTimeMinutes,
}: {
  date: string;
  readingTimeMinutes?: number;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400">
      <time dateTime={date}>{dateFormat.format(new Date(date))}</time>
      {readingTimeMinutes !== undefined && (
        <>
          <span aria-hidden="true">·</span>
          <span>{readingTimeMinutes} min read</span>
        </>
      )}
    </div>
  );
}

export function PostTags({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-2 text-xs" aria-label="Tags">
      {tags.map((tag) => (
        <li key={tag}>
          <Badge variant="brand" label={tag} />
        </li>
      ))}
    </ul>
  );
}
