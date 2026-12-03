import "server-only";
import { and, eq, isNotNull } from "drizzle-orm";
import { getDb } from "../db";
import { streamMembers, streams, type Stream } from "../db/schema";
import { StreamError } from "./service";

export type StreamRole = "owner" | "cohost";

/**
 * Loads a stream for its owner or an accepted co-host. Owner-only actions (edit, delete,
 * manage co-hosts) keep using getStreamForHost.
 */
export async function getStreamAccess(streamId: string, userId: string): Promise<{ stream: Stream; role: StreamRole }> {
  if (!/^[0-9a-f-]{36}$/i.test(streamId)) throw new StreamError("not_found");
  const [stream] = await getDb().select().from(streams).where(eq(streams.id, streamId)).limit(1);
  if (!stream) throw new StreamError("not_found");
  if (stream.hostId === userId) return { stream, role: "owner" };
  const [member] = await getDb()
    .select({ id: streamMembers.id })
    .from(streamMembers)
    .where(and(eq(streamMembers.streamId, streamId), eq(streamMembers.userId, userId), isNotNull(streamMembers.acceptedAt)))
    .limit(1);
  if (!member) throw new StreamError("not_found");
  return { stream, role: "cohost" };
}
