import type { ReleaseSession } from "./release-session.ts";

export interface ReleaseChat {
  mount(session: ReleaseSession): Promise<"ready" | "failed">;
}
