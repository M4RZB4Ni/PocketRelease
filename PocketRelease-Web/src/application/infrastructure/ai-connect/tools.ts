import type { ToolSource } from "@tensorpass/aiconnect";
import type { ReleaseSession } from "../../../domain/companion/release-session.ts";

export const readNotesTool = "read_release_notes";

function isEmptyObject(args: unknown): boolean {
  if (args === null || typeof args !== "object" || Array.isArray(args)) return false;
  const prototype = Object.getPrototypeOf(args);
  return (prototype === Object.prototype || prototype === null) && Reflect.ownKeys(args).length === 0;
}

export function releaseTools(session: ReleaseSession): ToolSource {
  return {
    async listTools() {
      return [{
        name: readNotesTool,
        description: `Read the notes for PocketRelease milestone ${session.notes.id} only. Takes no arguments.`,
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        annotations: { readOnlyHint: true, openWorldHint: false },
      }];
    },
    async callTool(requested, args) {
      if (requested !== readNotesTool) throw new Error("Unknown tool");
      if (!isEmptyObject(args)) throw new Error("Expected an empty argument object");
      return JSON.stringify(session.notes);
    },
  };
}
