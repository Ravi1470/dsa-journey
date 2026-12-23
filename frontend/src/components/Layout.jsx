import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ListChecks,
  FolderTree,
  RotateCcw,
  CalendarClock,
  BarChart3,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Sun,
  Moon,
  Terminal
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/client';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/questions', label: 'All Questions', icon: ListChecks },
  { to: '/topics', label: 'Topics', icon: FolderTree },
  { to: '/revision', label: 'Revision', icon: RotateCcw },
  { to: '/planner', label: 'Study Planner', icon: CalendarClock },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings }
];

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const isDark = (user?.themePreference || 'dark') !== 'light';

  const handleToggleTheme = async () => {
    const next = isDark ? 'light' : 'dark';
    try {
      const updated = await authApi.updateProfile({
        name: user?.name || 'User',
        themePreference: next
      });
      updateUser(updated);
    } catch {
      updateUser({ ...user, themePreference: next });
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = ({ mobile = false }) => (
    <div className="flex h-full flex-col justify-between bg-bg-secondary border-r border-border-subtle">
      <div>
        {/* Brand Header */}
        <div className="flex h-14 items-center justify-between px-3.5 border-b border-border-subtle">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/15 border border-accent/30 text-accent">
              <Terminal className="h-4 w-4" />
            </div>
            {(!collapsed || mobile) && (
              <div className="min-w-0">
                <div className="text-sm font-semibold tracking-tight text-text-primary truncate">
                  DSA Journey
                </div>
                <div className="text-[11px] text-text-secondary truncate">
                  Striver A2Z Tracker
                </div>
              </div>
            )}
          </div>
          {!mobile ? (
            <button
              onClick={() => setCollapsed((c) => !c)}
              className="rounded-md p-1.5 text-text-secondary hover:bg-bg-hover hover:text-text-primary transition-colors"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label="Toggle sidebar"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          ) : (
            <button
              onClick={() => setMobileOpen(false)}
              className="rounded-md p-1.5 text-text-secondary hover:bg-bg-hover hover:text-text-primary"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="p-2.5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => mobile && setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-accent/15 text-accent border border-accent/25'
                      : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary border border-transparent'
                  }`
                }
                title={collapsed && !mobile ? item.label : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {(!collapsed || mobile) && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile + Theme + Logout */}
      <div className="border-t border-border-subtle p-2.5 space-y-2">
        <button
          onClick={handleToggleTheme}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-text-secondary hover:bg-bg-hover hover:text-text-primary transition-colors"
          title="Switch theme"
        >
          {isDark ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
          {(!collapsed || mobile) && <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>}
        </button>

        <div className="flex items-center justify-between gap-2 rounded-lg bg-bg-card border border-border-subtle px-2.5 py-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/20 text-xs font-semibold text-accent uppercase">
              {user?.name?.charAt(0) || 'U'}
            </div>
            {(!collapsed || mobile) && (
              <div className="min-w-0">
                <div className="text-xs font-medium text-text-primary truncate">{user?.name || 'User'}</div>
                <div className="text-[11px] text-text-secondary truncate">{user?.email || ''}</div>
              </div>
            )}
          </div>
          {(!collapsed || mobile) && (
            <button
              onClick={handleLogout}
              className="rounded-md p-1.5 text-text-secondary hover:bg-bg-hover hover:text-status-error transition-colors"
              title="Logout"
              aria-label="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
        {collapsed && !mobile && (
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center rounded-lg p-2 text-text-secondary hover:bg-bg-hover hover:text-status-error transition-colors"
            title="Logout"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-bg-main text-text-primary">
      {/* Desktop Sidebar */}
      <aside className={`hidden md:block shrink-0 transition-all duration-200 ${collapsed ? 'w-16' : 'w-60'}`}>
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Header + Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-64 max-w-[80vw] h-full">
            <SidebarContent mobile />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex md:hidden h-14 items-center justify-between border-b border-border-subtle bg-bg-secondary px-4">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-1.5 text-text-secondary hover:bg-bg-hover hover:text-text-primary"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-accent" />
              <span className="text-sm font-semibold">DSA Journey</span>
            </div>
          </div>
          <span className="text-xs text-text-secondary truncate max-w-[140px]">{user?.name}</span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
