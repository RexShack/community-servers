import { AdminShell, Panel, buttonClass, inputClass } from "@/components/admin/ui";
import { saveAnnouncement } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { sql } from "@/lib/db";

export default async function AdminAnnouncement({ searchParams }: PageProps<"/admin/announcement">) {
  await requireAdmin();
  const { msg } = await searchParams;
  const [a] = await sql()!<{ message: string; link: string; enabled: boolean }[]>`
    select message, link, enabled from site_admin.announcement where id = 1`;
  return (
    <AdminShell current="/admin/announcement" msg={msg}>
      <Panel title="Site-wide banner">
        <form action={saveAnnouncement} className="flex max-w-xl flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-muted">Message</span>
            <input name="message" maxLength={240} defaultValue={a?.message} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-muted">Link (optional): https://… or a page on this site such as /redm</span>
            <input name="link" maxLength={300} defaultValue={a?.link} className={inputClass} />
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="enabled" defaultChecked={a?.enabled} /> Show on the site
          </label>
          <button className={`${buttonClass} self-start`}>Save</button>
        </form>
      </Panel>
    </AdminShell>
  );
}
