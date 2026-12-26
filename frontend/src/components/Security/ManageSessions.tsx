import { Clock, MonitorSmartphone } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "react-toastify";
import { UAParser } from "ua-parser-js";
import { authClient } from "@/lib/auth";
import { timeAgo } from "@/utils/time";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { queryClient } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { SecurityContextState } from "@/types";

type DeviceSession = {
  id: string;
  token: string;
  userAgent?: string | null;
  createdAt: Date;
};

type PendingRevoke = {
  token: string;
  isCurrent: boolean;
  label: string;
};

export function ManageSessions({
  activeSection,
  setActiveSection,
}: SecurityContextState) {
  const navigate = useNavigate();
  const { data: sessions, isLoading } = useQuery({
    queryKey: ["device-sessions"],
    queryFn: () => authClient.listSessions(),
  });
  const { data: currentSession } = useQuery({
    queryKey: ["session"],
    queryFn: () => authClient.getSession(),
  });
  const currentToken = currentSession?.data?.session?.token;

  const [pending, setPending] = useState<PendingRevoke | null>(null);

  const revoke = useMutation({
    mutationFn: (token: string) => authClient.revokeSession({ token }),
    onSuccess: async (_data, token) => {
      if (token === currentToken) {
        // Clear the cached session first, so route guards don't bounce on it.
        queryClient.setQueryData(["session"], null);
        toast.success("Signed out");
        void navigate("/signIn", { replace: true });
        return;
      }
      toast.success("Signed out of that device");
      await queryClient.refetchQueries({ queryKey: ["device-sessions"] });
    },
    onError: () => toast.error("Couldn't sign out of that device"),
  });

  if (isLoading) {
    return <Skeleton className="h-18 rounded-2xl" />;
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={activeSection === "session"}
        aria-controls="manage-sessions-panel"
        className={cn(
          "w-full text-left cursor-pointer bg-card hover:bg-muted/50 active:bg-muted/70 transition-colors group flex items-center gap-4 p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
          activeSection === "session"
            ? "rounded-tl-2xl rounded-tr-2xl"
            : "rounded-2xl",
        )}
        onClick={() =>
          setActiveSection(activeSection === "session" ? null : "session")
        }
      >
        <div className="bg-muted p-2 rounded-full">
          <MonitorSmartphone
            size={18}
            className="text-muted-foreground stroke-2"
          />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium">Active sessions</p>
          <p className="text-xs text-muted-foreground">
            {sessions?.data?.length || 0} devices
          </p>
        </div>
      </button>
      <AnimatePresence>
        {activeSection === "session" && (
          <motion.div
            id="manage-sessions-panel"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            style={{ overflow: "hidden" }}
          >
            <div className="w-full border-t bg-card rounded-bl-2xl rounded-br-2xl">
              {sessions?.data?.length ? (
                sessions.data.map((session) => (
                  <SessionItem
                    key={session.id}
                    session={session}
                    isCurrent={session.token === currentToken}
                    isRevoking={
                      revoke.isPending && revoke.variables === session.token
                    }
                    onRequestRevoke={setPending}
                  />
                ))
              ) : (
                <p className="p-4 text-sm text-muted-foreground">
                  No active sessions.
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AlertDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending?.isCurrent
                ? "Sign out of this device?"
                : "Sign out this device?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pending?.isCurrent
                ? "You'll be signed out of this device and returned to the sign-in page."
                : `${pending?.label ?? "This device"} will need to sign in again.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it signed in</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (pending) revoke.mutate(pending.token);
                setPending(null);
              }}
            >
              Sign out
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SessionItem({
  session,
  isCurrent,
  isRevoking,
  onRequestRevoke,
}: {
  session: DeviceSession;
  isCurrent: boolean;
  isRevoking: boolean;
  onRequestRevoke: (pending: PendingRevoke) => void;
}) {
  const { browser, device } = UAParser(session.userAgent ?? "");
  const label = `${browser.name ?? "Unknown browser"} on ${device.type || "Unknown device"}`;

  return (
    <div className="flex items-center justify-between p-4">
      <div className="flex items-center gap-4">
        <MonitorSmartphone
          size={18}
          className="text-muted-foreground stroke-2"
        />
        <div className="space-y-1">
          <p className="text-sm font-medium">
            {label}
            {isCurrent && (
              <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-[10px] font-normal text-muted-foreground">
                This device
              </span>
            )}
          </p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock size={12} />
            {timeAgo(session.createdAt)}
          </p>
        </div>
      </div>
      <Button
        variant="ghost"
        className="h-10 px-4 text-xs text-destructive hover:bg-transparent"
        disabled={isRevoking}
        onClick={() =>
          onRequestRevoke({
            token: session.token,
            isCurrent,
            label,
          })
        }
      >
        {isRevoking ? "Signing out..." : "Sign out"}
      </Button>
    </div>
  );
}
