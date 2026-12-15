import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { getCfxServer } from "@/lib/providers/cfx";

// Old links were /server/<cfx join code>. Server pages now live under their game: /redm/<id>.
export default function LegacyServerPage({ params }: PageProps<"/server/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-72 max-w-6xl animate-pulse px-4 py-8 sm:px-6" />}>
      <Redirect params={params} />
    </Suspense>
  );
}

async function Redirect({ params }: { params: PageProps<"/server/[id]">["params"] }): Promise<never> {
  const { id } = await params;
  const server = await getCfxServer(id);
  if (!server) notFound();
  permanentRedirect(`/${server.game}/${server.id}`);
}
