import { NavLink, useNavigate } from "react-router-dom";
import {
  Boxes,
  LayoutDashboard,
  LogOut,
  Plug,
  ScrollText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/store/auth";
import { EndpointSwitcher } from "@/components/common/EndpointSwitcher";

const NAV = [
  {
    to: "/",
    label: "Dashboard",
    description: "Overview & KPIs",
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: "/projects",
    label: "Projects",
    description: "Workspaces",
    icon: Boxes,
    end: false,
  },
  {
    to: "/logs",
    label: "Logs",
    description: "Live task feed",
    icon: ScrollText,
    end: false,
  },
  {
    to: "/integrations",
    label: "Integrations",
    description: "Providers & trackers",
    icon: Plug,
    end: false,
  },
] as const;

export function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
      {/* Brand */}
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
          <Logo />
        </div>
        <div className="leading-tight">
          <div className="text-[15px] font-semibold tracking-tight text-foreground">
            Maintenance
          </div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
            udevs · agent
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-0.5 px-3 py-4">
        <div className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Workspace
        </div>
        {NAV.map(({ to, label, description, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="block">
            {({ isActive }) => (
              <div
                className={cn(
                  "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors",
                  isActive
                    ? "bg-primary-soft text-primary"
                    : "text-foreground/85 hover:bg-muted",
                )}
              >
                {isActive ? (
                  <span className="absolute inset-y-2 left-0 w-1 rounded-r bg-primary" />
                ) : null}
                <div
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground group-hover:bg-background group-hover:text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="text-sm font-medium">{label}</div>
                  <div
                    className={cn(
                      "text-[11px]",
                      isActive ? "text-primary/70" : "text-muted-foreground",
                    )}
                  >
                    {description}
                  </div>
                </div>
              </div>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="space-y-3 border-t border-sidebar-border p-4">
        <UserCard />
        <EndpointSwitcher />
      </div>
    </aside>
  );
}

function UserCard() {
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const navigate = useNavigate();

  const initials = (user?.name ?? user?.username ?? "U")
    .split(/\s+/)
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const onLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-background p-2">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
        {initials}
      </div>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-sm font-medium text-foreground">
          {user?.name ?? "Signed in"}
        </div>
        <div className="truncate text-[11px] text-muted-foreground">
          {user?.username ?? "—"} · {user?.role ?? "viewer"}
        </div>
      </div>
      <button
        onClick={onLogout}
        title="Sign out"
        className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
      <path
        d="M5 18V8l7 5 7-5v10"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MobileTabBar() {
  return (
    <nav className="sticky bottom-0 z-30 flex items-center justify-around border-t border-border bg-background/95 px-2 py-2 backdrop-blur-sm lg:hidden">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cn(
              "flex flex-1 flex-col items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
              isActive
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground",
            )
          }
        >
          <Icon className="h-4 w-4" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
