"use client";

import React, { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Bell, CheckCheck, BellRing, AlertTriangle } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn, formatRelativeTime } from "@/lib/utils";
import { UrgencyBadge } from "./StatusBadges";

export function NotificationsPanel() {
  const { sessionToken, sessionData } = useAuth();
  const { toast } = useToast();
  const [pushPerm, setPushPerm] = useState<string>("default");
  const lastSeenIdRef = useRef<string | null>(null);

  const data = useQuery(
    api.notifications.getMyNotifications,
    sessionToken ? { sessionToken } : "skip"
  );

  const markRead = useMutation(api.notifications.markNotificationRead);
  const markAllRead = useMutation(api.notifications.markAllNotificationsRead);
  const updatePushConsent = useMutation(api.notifications.updateWebPushConsent);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (typeof window !== "undefined" && "Notification" in window) {
        setPushPerm(Notification.permission);
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!data?.notifications?.length) return;
    const latest = data.notifications[0];
    if (
      lastSeenIdRef.current &&
      lastSeenIdRef.current !== latest._id &&
      !latest.isRead &&
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      new Notification(latest.title, { body: latest.message });
    }
    lastSeenIdRef.current = latest._id;
  }, [data?.notifications]);

  const handleEnableBrowserPush = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast({
        title: "Browser notifications unavailable",
        description: "Your browser does not support Web Push notifications.",
        variant: "error",
      });
      return;
    }
    const perm = await Notification.requestPermission();
    setPushPerm(perm);
    if (sessionToken) {
      await updatePushConsent({
        sessionToken,
        granted: perm === "granted",
      });
    }
    toast({
      title:
        perm === "granted"
          ? "Browser notifications enabled"
          : "Notification permission declined",
      description:
        perm === "granted"
          ? "You will receive instant emergency alerts in your browser."
          : "You can still view all real-time alerts inside your dashboard.",
      variant: perm === "granted" ? "success" : "info",
    });
  };

  if (!data) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  const pushConsented = sessionData?.consents?.some(
    (c) => c.consentType === "web_push" && c.granted
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-neutral-900">Notifications</h1>
          <p className="text-sm text-neutral-600">
            Real-time emergency blood alerts, request status updates, and camp announcements.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {pushPerm !== "granted" || !pushConsented ? (
            <button
              type="button"
              onClick={handleEnableBrowserPush}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FFF5F5] px-3.5 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
            >
              <BellRing className="h-4 w-4" aria-hidden="true" />
              <span>Enable Browser Alerts</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 border border-emerald-200">
              <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Browser Push Active</span>
            </span>
          )}

          {data.unreadCount > 0 && sessionToken ? (
            <button
              type="button"
              onClick={() => markAllRead({ sessionToken })}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#DC2626] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              <span>Mark All Read ({data.unreadCount})</span>
            </button>
          ) : null}
        </div>
      </div>

      {data.notifications.length === 0 ? (
        <div className="rounded-2xl border border-[#FECACA] bg-white p-10 text-center shadow-sm">
          <Bell className="mx-auto h-10 w-10 text-[#DC2626]/50" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-neutral-900">
            No notifications yet
          </h2>
          <p className="mt-1 text-sm text-neutral-500">
            Real-time alerts for matching blood requests and updates will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.notifications.map((n) => (
            <div
              key={n._id}
              className={cn(
                "flex flex-col gap-3 rounded-2xl border p-4 shadow-sm transition-colors sm:flex-row sm:items-center sm:justify-between",
                n.isRead
                  ? "border-neutral-200 bg-white"
                  : "border-[#FECACA] bg-[#FFF5F5]"
              )}
            >
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                    n.urgency === "Critical"
                      ? "bg-[#DC2626] text-white"
                      : "bg-[#FEE2E2] text-[#B91C1C]"
                  )}
                >
                  {n.urgency === "Critical" ? (
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-neutral-900">
                      {n.title}
                    </p>
                    {n.urgency ? <UrgencyBadge urgency={n.urgency} /> : null}
                    {!n.isRead ? (
                      <span className="rounded-full bg-[#DC2626] px-2 py-0.5 text-[10px] font-bold text-white">
                        NEW
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-neutral-700 leading-relaxed">
                    {n.message}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {formatRelativeTime(n.createdAt)}
                  </p>
                </div>
              </div>
              {!n.isRead && sessionToken ? (
                <button
                  type="button"
                  onClick={() =>
                    markRead({ sessionToken, notificationId: n._id })
                  }
                  className="self-start sm:self-center shrink-0 rounded-xl border border-[#FECACA] bg-white px-3 py-1.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
                >
                  Mark Read
                </button>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
