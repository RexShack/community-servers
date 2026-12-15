// The stats collector. Vercel runs it every 15 minutes through the "snapshot" schedule in
// vercel.json. The schedule trigger makes it a private function: only Vercel's scheduler can call it.
// Runs are idempotent (one sample per 15-minute slot), so a repeat or overlapping run is harmless.
import { handleSchedule } from "@vercel/schedules";
import { revalidateTag } from "next/cache";
import { collectSnapshot } from "@/lib/stats/collect";
import { STATS_TAG } from "@/lib/stats/queries";

export const maxDuration = 60;

// Hobby plans run up to 15 minutes late (jitter). Anything older is a backlog delivery after an
// outage: today's numbers would be filed under an old slot, so skip it.
const MAX_LATENESS_MS = 20 * 60_000;

export const POST = handleSchedule(async (metadata) => {
  if (Date.now() - metadata.scheduledAt.getTime() > MAX_LATENESS_MS) {
    console.log(`snapshot ${metadata.executionId} skipped: scheduled for ${metadata.scheduledAt.toISOString()}`);
    return;
  }
  const result = await collectSnapshot(metadata.scheduledAt);
  revalidateTag(STATS_TAG, "max");
  console.log(`snapshot ${metadata.executionId}`, JSON.stringify(result));
});
