// Live status badge: /badge/redm/<join code>.svg. Drop it in a README, forum signature or site.
import { badgeSvg, getLiveStatus } from "@/lib/badge";
import { isGameId } from "@/lib/games";
import { SERVER_ID } from "@/lib/claims/config";

export async function GET(_req: Request, ctx: RouteContext<"/badge/[game]/[id]">) {
  const { game, id: raw } = await ctx.params;
  const id = raw.replace(/\.svg$/i, "");
  if (!isGameId(game) || !SERVER_ID.test(id)) return new Response("Not found", { status: 404 });
  const svg = badgeSvg(game, await getLiveStatus(game, id));
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=600",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
