import { createFileRoute } from "@tanstack/react-router";
import { handleTtsRequest } from "@/lib/tts.server";

export const Route = createFileRoute("/api/tts")({
  server: {
    handlers: {
      POST: ({ request }) => handleTtsRequest(request),
    },
  },
});
