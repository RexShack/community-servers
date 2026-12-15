// Live widget for an <iframe>: /embed/redm/<join code>. The only pages other sites may frame
// (see next.config.ts), because they have no sign-in or buttons that change anything.
import { getLiveStatus, widgetHtml } from "@/lib/badge";
import { isGameId } from "@/lib/games";
import { SERVER_ID } from "@/lib/claims/config";
import { absoluteUrl } from "@/lib/site";

export async function GET(req: Request, ctx: RouteContext<"/embed/[game]/[id]">) {
  const { game, id } = await ctx.params;
  if (!isGameId(game) || !SERVER_ID.test(id)) return new Response("Not found", { status: 404 });
  const light = new URL(req.url).searchParams.get("theme") === "light";
  const html = widgetHtml(game, id, await getLiveStatus(game, id), absoluteUrl(`/${game}/${id}`), light);
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
      "Content-Security-Policy": "default-src 'none'; img-src https:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors *",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
