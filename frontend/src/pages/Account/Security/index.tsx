import { authClient } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ChevronLeft } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { ManageEmail } from "@/components/Security/ManageEmail";
import { ManagePassword } from "@/components/Security/ManagePassword";
import { ManageSessions } from "@/components/Security/ManageSessions";
import type { SecuritySection } from "@/types";

export function Security() {
  const { data: session, isLoading: sessionLoading } = useQuery({
    queryKey: ["session"],
    queryFn: () => authClient.getSession(),
  });

  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<SecuritySection>(null);

  const user = session?.data?.user;

  useEffect(() => {
    if (!sessionLoading && !user) {
      void navigate("/signIn", { replace: true });
    }
  }, [sessionLoading, user, navigate]);

  if (sessionLoading || !user) {
    return (
      <div className="absolute left-[50%] top-[50%] translate-x-[-50%] translate-y-[-50%]">
        <Spinner className="size-7" />
      </div>
    );
  }

  return (
    <div className="space-y-8 mx-auto">
      <div className="space-y-2">
        <Link
          to="/account"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
          Account
        </Link>
        <h1 className="font-heading text-3xl font-medium">Security</h1>
      </div>
      <div className="space-y-4">
        <ManageEmail
          activeSection={activeSection}
          setActiveSection={setActiveSection}
        />
        <ManagePassword
          activeSection={activeSection}
          setActiveSection={setActiveSection}
        />
        <ManageSessions
          activeSection={activeSection}
          setActiveSection={setActiveSection}
        />
      </div>
    </div>
  );
}
