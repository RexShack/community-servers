// Report alerts: a message to each Discord webhook an admin has set up for reports.
import "server-only";
import { sql } from "../db";
import { GAMES } from "../games";
import { SITE_NAME, absoluteUrl } from "../site";
import { plain, post } from "../boosts/alerts";

type Hook = { id: string; url: string; show_member: boolean };

export async function sendReportAlert(game: keyof typeof GAMES, serverId: string, serverName: string, reason: string, member: string) {
  const db = sql();
  if (!db) return;
  try {
    const hooks = await db<Hook[]>`
      select id, url, show_member from site_admin.webhook
      where enabled and kind = 'report' and (game is null or game = ${game})`;
    if (hooks.length === 0) return;
    const url = absoluteUrl(`/${game}/${encodeURIComponent(serverId)}`);
    await Promise.all(
      hooks.map((hook) =>
        post(hook, {
          embeds: [
            {
              title: `🚩 ${plain(serverName || serverId, 200)} was reported`,
              url,
              description: `${plain(reason, 1000)}\n\n[View the server](${url}) · [Open reports](${absoluteUrl("/admin/reports")})`,
              color: 0xf87171,
              fields: [
                { name: "Game", value: GAMES[game].name, inline: true },
                { name: "Reported by", value: hook.show_member ? plain(member, 60) : "A member", inline: true },
              ],
              footer: { text: SITE_NAME },
              timestamp: new Date().toISOString(),
            },
          ],
        }),
      ),
    );
  } catch (e) {
    console.error("sendReportAlert failed", e);
  }
}
