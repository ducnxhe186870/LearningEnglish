"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/i18n/client";
import { API_BASE, queryKeys } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";

/** Gateway WebSocket origin = API base with the trailing `/api` prefix removed. */
const WS_URL = API_BASE.replace(/\/api\/?$/, "");

/**
 * Mounts a single authenticated Socket.IO connection for the session. When the
 * upload → AI → learning pipeline finishes, the gateway pushes `vocab-ready`,
 * and we refresh the affected caches + surface a toast — no polling needed.
 * Renders nothing.
 */
export function RealtimeListener() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const t = useT();
  const token = useAuthStore((s) => s.accessToken);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated || !token) return;

    const socket = io(WS_URL, {
      auth: { token },
      transports: ["websocket"],
    });

    socket.on("vocab-ready", (data: { vocabCount?: number }) => {
      for (const key of [
        queryKeys.uploads,
        queryKeys.topics,
        queryKeys.stats,
        queryKeys.studyDeck,
        queryKeys.notifications,
        queryKeys.activity,
      ]) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
      toast({
        title: t("realtime.vocabReadyTitle"),
        description: t("realtime.vocabReadyBody", { count: data.vocabCount ?? 0 }),
        variant: "success",
      });
    });

    socket.on("review-reminder", () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    });

    return () => {
      socket.disconnect();
    };
  }, [isAuthenticated, token, queryClient, toast, t]);

  return null;
}
