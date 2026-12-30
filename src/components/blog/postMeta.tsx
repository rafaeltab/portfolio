import { Badge } from "@/components/badge";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

export function PostDate({ date }: { date: string }) {
  return (
    <time
      dateTime={date}
      className="text-sm dark:text-neutral-400 text-neutral-600"
    >
      {dateFormat.format(new Date(date))}
    </time>
  );
}

export function PostTags({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-2 text-xs" aria-label="Tags">
      {tags.map((tag) => (
        <li key={tag}>
          <Badge variant="blue" label={tag} />
        </li>
      ))}
    </ul>
  );
}
