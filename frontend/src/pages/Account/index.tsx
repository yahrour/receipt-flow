import {
  ChevronRight,
  LogIn,
  LogOut,
  UserCircle,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router";
import { ACCOUNT_TABS } from "@/constants";
import { queryClient } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import type { UserSession } from "@/types";

export function Account() {
  const { data, isLoading } = useQuery({
    queryKey: ["session"],
    queryFn: () => authClient.getSession(),
  });
  const session = data?.data?.user;

  return (
    <div className="space-y-8 mx-auto">
      <h1 className="font-heading text-3xl font-medium">Account</h1>
      <div className="space-y-4">
        <Header session={session} isLoading={isLoading} />
        {session && (
          <div className="space-y-2">
            {ACCOUNT_TABS.map((tab) => (
              <Tab
                key={tab.link}
                link={tab.link}
                title={tab.title}
                description={tab.description}
                icon={tab.icon}
              />
            ))}
          </div>
        )}
        <SignMethods session={session} isLoading={isLoading} />
      </div>
    </div>
  );
}

function Header({
  session,
  isLoading,
}: {
  session: UserSession | null | undefined;
  isLoading: boolean;
}) {
  if (isLoading) {
    return <Skeleton className="h-22 rounded-2xl" />;
  }

  if (!session) {
    return (
      <div className="bg-card flex items-center gap-4 p-4 rounded-2xl">
        <div className="bg-muted p-4 rounded-full">
          <UserCircle size={24} className="text-muted-foreground stroke-2" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium">Not signed in</p>
          <p className="text-xs text-muted-foreground">
            Sign in to sync your receipts
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card flex items-center gap-4 p-4 rounded-2xl">
      {session.image ? (
        <img
          src={session.image}
          alt="profile"
          className="rounded-full size-14 stroke-2"
        />
      ) : (
        <div className="bg-muted p-4 rounded-full">
          <UserCircle size={24} className="text-muted-foreground stroke-2" />
        </div>
      )}
      <div className="space-y-1">
        <p className="text-sm font-medium">{session.name}</p>
        <p className="text-sm text-muted-foreground">{session.email}</p>
      </div>
    </div>
  );
}

function SignMethods({
  session,
  isLoading,
}: {
  session: UserSession | null | undefined;
  isLoading: boolean;
}) {
  const navigate = useNavigate();
  const handleSignOut = async () => {
    await authClient.signOut();
    // Clear the cached session so the sign-in page doesn't bounce on stale data.
    queryClient.setQueryData(["session"], null);
    void navigate("/signIn", { replace: true });
  };

  if (isLoading) {
    return <Skeleton className="h-15 rounded-4xl" />;
  }

  if (!session) {
    return (
      <div className="w-full flex justify-between items-center gap-4">
        <Link
          to="/signIn"
          className={cn(buttonVariants({ variant: "default" }), "flex-1 py-5")}
        >
          <LogIn />
          Sign In
        </Link>
        <Link
          to="/signUp"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "flex-1 py-5 bg-card shadow-none",
          )}
        >
          <UserPlus />
          Sign Up
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full flex justify-between items-center gap-4">
      <Button
        className="py-5 cursor-pointer w-full"
        variant="destructive"
        onClick={() => void handleSignOut()}
      >
        <LogOut />
        Sign Out
      </Button>
    </div>
  );
}

function Tab({
  link,
  title,
  description,
  icon: Icon,
}: {
  link: string;
  title: string;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <Link
      to={link}
      className="bg-card hover:bg-muted/50 active:bg-muted/70 transition-colors group flex items-center gap-4 p-4 rounded-2xl"
    >
      <div className="bg-muted p-2 rounded-full">
        <Icon size={18} className="text-muted-foreground stroke-2" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <ChevronRight
        className="text-muted-foreground ml-auto group-hover:translate-x-1 transition-transform"
        size={18}
      />
    </Link>
  );
}
