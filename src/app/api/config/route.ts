import { connection } from "next/server";
import { getServerConfigStatus } from "@/lib/llm/registry";

/**
 * Returns ONLY non-secret server provider configuration status (booleans & preset IDs).
 * Never exposes API keys or internal URLs.
 */
export async function GET() {
  await connection();
  const status = getServerConfigStatus();
  return Response.json(status, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
