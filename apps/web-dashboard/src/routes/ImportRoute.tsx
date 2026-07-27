import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload } from 'lucide-react';
import { db } from 'nightowl-shared-db';
import { HOSTING_MODE } from '../lib/hostingMode';
import { copy } from '../lib/copy';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/feedback/ErrorState';

interface ImportProgress {
  stage: 'idle' | 'reading' | 'validating' | 'writing' | 'done' | 'error';
  errorMessage?: string;
}

export function ImportRoute() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<ImportProgress>({ stage: 'idle' });
  const [dragActive, setDragActive] = useState(false);

  if (HOSTING_MODE !== 'vercel') {
    return <ErrorState message="Import is only available in the Vercel demo version." />;
  }

  async function processFile(file: File) {
    setProgress({ stage: 'reading' });

    try {
      // Check file size
      if (file.size > 20 * 1024 * 1024) {
        const shouldContinue = window.confirm(copy.dashboard.import.errorTooLarge);
        if (!shouldContinue) {
          setProgress({ stage: 'idle' });
          return;
        }
      }

      // Read JSON
      const text = await file.text();
      let parsed: any;

      try {
        parsed = JSON.parse(text);
      } catch {
        setProgress({ stage: 'error', errorMessage: copy.dashboard.import.errorInvalidJson });
        return;
      }

      setProgress({ stage: 'validating' });

      // Validate shape — basic sanity checks (no Zod dependency needed)
      if (
        parsed.format !== 'nightowl-export' ||
        parsed.formatVersion !== 1 ||
        !parsed.data ||
        !parsed.data.visits ||
        !parsed.data.domainOverrides ||
        !parsed.data.weeklyReports ||
        !parsed.data.settings
      ) {
        setProgress({ stage: 'error', errorMessage: copy.dashboard.import.errorInvalidJson });
        return;
      }

      setProgress({ stage: 'writing' });

      // Write all data to local IndexedDB
      await db.transaction('rw', [db.visits, db.domainOverrides, db.weeklyReports, db.settings], async () => {
        await db.visits.bulkPut(parsed.data.visits);
        await db.domainOverrides.bulkPut(parsed.data.domainOverrides);
        await db.weeklyReports.bulkPut(parsed.data.weeklyReports);
        await db.settings.bulkPut(parsed.data.settings);
      });

      setProgress({ stage: 'done' });

      // Navigate to overview after a brief moment
      setTimeout(() => navigate('/'), 1500);
    } catch (err) {
      setProgress({ stage: 'error', errorMessage: `Import failed: ${String(err)}` });
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  }

  const stageLabels: Record<string, string> = {
    reading: 'Reading file…',
    validating: 'Validating export…',
    writing: 'Writing to database…',
    done: copy.dashboard.import.success,
  };

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-semibold text-text-primary mb-2">{copy.dashboard.import.title}</h1>
      <p className="text-sm text-text-secondary mb-6">{copy.dashboard.import.dropzone}</p>

      <Card>
        {progress.stage === 'error' && (
          <ErrorState message={progress.errorMessage ?? copy.dashboard.import.error} />
        )}

        {progress.stage === 'done' && (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <span className="text-4xl mb-4">✓</span>
            <h2 className="text-lg font-semibold text-accent mb-2">{copy.dashboard.import.success}</h2>
            <p className="text-sm text-text-secondary">Redirecting to your dashboard…</p>
          </div>
        )}

        {progress.stage !== 'error' && progress.stage !== 'done' && progress.stage !== 'idle' && (
          <div className="flex flex-col items-center justify-center py-8">
            <Spinner size={28} />
            <p className="mt-3 text-sm text-text-secondary">{stageLabels[progress.stage]}</p>
          </div>
        )}

        {progress.stage === 'idle' && (
          <div
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`flex flex-col items-center justify-center py-12 cursor-pointer rounded-lg border-2 transition-colors ${
              dragActive ? 'border-accent bg-accent/5' : 'border-border-default hover:border-accent/50'
            }`}
          >
            <Upload className="w-8 h-8 text-text-muted mb-3" />
            <span className="text-sm text-text-secondary text-center max-w-xs">
              {copy.dashboard.import.dropzone}
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>
        )}
      </Card>
    </div>
  );
}