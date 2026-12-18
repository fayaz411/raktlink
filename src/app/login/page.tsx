"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "convex/react";
import {
  Building2,
  Droplets,
  Eye,
  EyeOff,
  Hospital,
  Lock,
} from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { cn, roleDashboardPath } from "@/lib/utils";

type SelectableRole = "donor" | "hospital" | "blood_bank" | "admin";

const ROLE_CARDS: Array<{
  role: "donor" | "hospital" | "blood_bank";
  title: string;
  desc: string;
  icon: typeof Droplets;
}> = [
  {
    role: "donor",
    title: "User / Donor",
    desc: "Donate blood, request blood, discover blood banks and receive emergency notifications.",
    icon: Droplets,
  },
  {
    role: "hospital",
    title: "Hospital",
    desc: "Create blood requests, contact consenting donors and check blood bank availability.",
    icon: Hospital,
  },
  {
    role: "blood_bank",
    title: "Blood Bank",
    desc: "Manage blood inventory, respond to hospital requests and publish donation camps.",
    icon: Building2,
  },
];

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setClientSession } = useAuth();
  const { toast } = useToast();
  const loginMutation = useMutation(api.auth.login);

  const [selectedRole, setSelectedRole] = useState<SelectableRole>("donor");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await loginMutation({
        email,
        password,
        expectedRole: selectedRole,
      });
      await setClientSession(res.sessionToken, res.role);
      toast({
        title: `Welcome back, ${res.name}`,
        description: "Redirecting to your RaktLink portal.",
        variant: "success",
      });
      const redirectParam = searchParams.get("redirect");
      const target =
        redirectParam && redirectParam.startsWith("/dashboard")
          ? redirectParam
          : roleDashboardPath(res.role);
      router.push(target);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unable to sign in. Please check credentials.";
      setErrorMsg(msg);
      toast({
        title: "Sign-in failed",
        description: msg,
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900">
          Sign In to RaktLink
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          Select your portal role to access your real-time healthcare dashboard.
        </p>
      </div>

      {/* Role Selection Cards */}
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {ROLE_CARDS.map((card) => {
          const Icon = card.icon;
          const active = selectedRole === card.role;
          return (
            <button
              key={card.role}
              type="button"
              onClick={() => {
                setSelectedRole(card.role);
                setErrorMsg(null);
              }}
              aria-pressed={active}
              className={cn(
                "flex flex-col items-start rounded-2xl border p-5 text-left transition-all",
                active
                  ? "border-[#DC2626] bg-white ring-2 ring-[#DC2626]/20 shadow-md"
                  : "border-[#FECACA] bg-white/80 hover:bg-white hover:shadow-sm"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <span
                  className={cn(
                    "inline-flex h-10 w-10 items-center justify-center rounded-xl",
                    active
                      ? "bg-[#DC2626] text-white"
                      : "bg-[#FEE2E2] text-[#B91C1C]"
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                {active ? (
                  <span className="rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-[11px] font-bold text-[#B91C1C]">
                    Selected
                  </span>
                ) : null}
              </div>
              <h2 className="mt-3 text-base font-bold text-neutral-900">
                {card.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                {card.desc}
              </p>
            </button>
          );
        })}
      </div>

      <div className="mx-auto mt-8 max-w-md rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between border-b border-[#FEE2E2] pb-4">
          <h2 className="text-lg font-bold text-neutral-900 capitalize">
            {selectedRole.replace("_", " ")} Login
          </h2>
          <button
            type="button"
            onClick={() => setSelectedRole(selectedRole === "admin" ? "donor" : "admin")}
            className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-500 hover:text-[#DC2626]"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{selectedRole === "admin" ? "Back to Portals" : "Admin Portal"}</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorMsg ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-[#B91C1C]"
            >
              {errorMsg}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="login-email"
              className="mb-1 block text-xs font-semibold text-neutral-800"
            >
              Email Address <span aria-hidden="true">*</span>
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-[#FECACA] bg-white px-3.5 text-sm"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="text-xs font-semibold text-neutral-800"
              >
                Password <span aria-hidden="true">*</span>
              </label>
              <button
                type="button"
                aria-pressed={showPassword}
                onClick={() => setShowPassword((s) => !s)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-600 hover:text-[#DC2626]"
              >
                {showPassword ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hide</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Show</span>
                  </>
                )}
              </button>
            </div>
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-[#FECACA] bg-white px-3.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#DC2626] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#B91C1C] disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-neutral-600">
          Need an account?{" "}
          <Link href="/register" className="font-bold text-[#DC2626] hover:underline">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-[#FFF5F5]">
      <PublicNavbar />
      <main id="main-content" className="flex-1">
        <Suspense fallback={<div className="p-12 text-center text-sm">Loading sign-in...</div>}>
          <LoginContent />
        </Suspense>
      </main>
      <PublicFooter />
    </div>
  );
}
