import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, LogOut, Monitor, Moon, Sun } from 'lucide-react';
import { useAuth } from '../auth/auth';
import { useTheme, type Theme } from '../theme/theme';
import './UserMenu.css';

const THEME_OPTIONS: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

export default function UserMenu() {
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();

  if (!user) return null;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="user-menu-trigger"
          aria-label={`Account menu for ${user.name}`}
        >
          {user.initials}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content className="menu user-menu-content" align="end" sideOffset={8}>
          <div className="user-menu-header">
            <div className="user-menu-name">{user.name}</div>
            {user.email ? <div className="user-menu-email">{user.email}</div> : null}
          </div>

          <DropdownMenu.Separator className="user-menu-sep" />

          <div className="user-menu-section-label">Theme</div>
          <DropdownMenu.RadioGroup value={theme} onValueChange={(v) => setTheme(v as Theme)}>
            {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
              <DropdownMenu.RadioItem
                key={value}
                value={value}
                className="menu-item user-menu-item"
                onSelect={(e) => e.preventDefault()}
              >
                <span className="user-menu-item-left">
                  <Icon size={14} aria-hidden="true" />
                  {label}
                </span>
                <DropdownMenu.ItemIndicator className="user-menu-check">
                  <Check size={14} aria-hidden="true" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>

          <DropdownMenu.Separator className="user-menu-sep" />

          <DropdownMenu.Item
            className="menu-item user-menu-item user-menu-signout"
            onSelect={() => void signOut()}
          >
            <span className="user-menu-item-left">
              <LogOut size={14} aria-hidden="true" />
              Sign out
            </span>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
