import { getAnnouncement } from "@/lib/site-content/queries";

/** The site-wide message admins can switch on. Renders nothing when it's off. */
export async function AnnouncementBanner() {
  const a = await getAnnouncement();
  if (!a) return null;
  const external = a.link.startsWith("https://");
  return (
    <div className="border-b border-accent/40 bg-accent/10 px-4 py-2.5 text-center text-sm">
      {a.message}
      {a.link && (
        <a
          href={a.link}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="ml-2 font-semibold underline underline-offset-2 hover:text-white"
        >
          Find out more
        </a>
      )}
    </div>
  );
}
