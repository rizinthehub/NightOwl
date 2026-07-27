import { useNavigate } from 'react-router-dom';
import { HOSTING_MODE } from '../lib/hostingMode';
import { copy } from '../lib/copy';
import { Card } from '../components/ui/Card';
import { ExportButton } from '../components/data/ExportButton';
import { DeleteDataButton } from '../components/data/DeleteDataButton';

export function SettingsRoute() {
  const navigate = useNavigate();

  let version = '1.0.0';
  let browser = 'unknown';
  if (HOSTING_MODE === 'extension' && typeof chrome !== 'undefined' && chrome.runtime) {
    version = chrome.runtime.getManifest().version;
    browser = navigator.userAgent.includes('Firefox') ? 'Firefox' : 'Chrome/Brave';
  }

  return (
    <div className="space-y-6">
      {/* Section 1: Data Control */}
      <Card>
        <h2 className="text-lg font-semibold text-text-primary mb-4">{copy.dashboard.settings.data}</h2>
        <ExportButton />
        <DeleteDataButton onDeleted={() => navigate('/')} />
      </Card>

      {/* Section 2: Retention */}
      <Card>
        <h2 className="text-lg font-semibold text-text-primary mb-2">{copy.dashboard.settings.retention}</h2>
        <p className="text-sm text-text-secondary">{copy.dashboard.settings.retentionDesc}</p>
      </Card>

      {/* Section 3: Sync (stubbed for V2) */}
      <Card>
        <h2 className="text-lg font-semibold text-text-primary mb-2">{copy.dashboard.settings.sync}</h2>
        <p className="text-sm text-text-secondary">{copy.dashboard.settings.syncDesc}</p>
      </Card>

      {/* Section 4: Privacy */}
      <Card>
        <h2 className="text-lg font-semibold text-text-primary mb-2">{copy.dashboard.settings.privacy}</h2>
        <p className="text-sm text-text-secondary mb-3">{copy.dashboard.settings.privacyDesc}</p>
        <div className="flex items-center gap-4">
          <a
            href="https://nightowl.vercel.app/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-accent hover:text-accent/80 font-medium transition-colors"
          >
            {copy.dashboard.settings.privacyLink}
          </a>
          <a
            href="https://github.com/AreYouNightOwl/NightOwl"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-accent hover:text-accent/80 font-medium transition-colors"
          >
            {copy.dashboard.settings.privacyGithub}
          </a>
        </div>
      </Card>

      {/* Section 5: About */}
      <Card>
        <h2 className="text-lg font-semibold text-text-primary mb-3">{copy.dashboard.settings.about}</h2>
        <div className="space-y-2 text-sm text-text-secondary">
          <div className="flex items-center gap-2">
            <span className="text-text-muted">{copy.dashboard.settings.aboutVersion}</span>
            <span className="font-mono text-text-primary">{version}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-text-muted">{copy.dashboard.settings.aboutBrowser}</span>
            <span className="font-mono text-text-primary">{browser}</span>
          </div>
          <p className="text-text-muted mt-2">{copy.dashboard.settings.aboutTagline}</p>
        </div>
      </Card>
    </div>
  );
}