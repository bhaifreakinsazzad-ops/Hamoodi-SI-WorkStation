import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { canInstall, install } = usePWAInstall();

  if (!canInstall) return null;

  return (
    <button
      type="button"
      onClick={() => void install()}
      className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-400/10 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-400/20 whitespace-nowrap shrink-0"
    >
      <Download className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Install App</span>
    </button>
  );
}
