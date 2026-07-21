import { copy } from '../../lib/copy';

export function Footer() {
  return (
    <footer className="border-t border-border-default py-6 px-4">
      <div className="max-w-6xl mx-auto flex items-center justify-between text-xs text-text-muted">
        <span>{copy.dashboard.footer.tagline}</span>
        <div className="flex items-center gap-4">
          <span>{copy.dashboard.footer.privacy}</span>
          <a
            href="https://github.com/AreYouNightOwl/NightOwl"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-text-secondary transition-colors"
          >
            {copy.dashboard.footer.source}
          </a>
        </div>
      </div>
    </footer>
  );
}