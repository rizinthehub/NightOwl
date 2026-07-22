import { useState } from 'react';
import type { HonestVsLinkedInData, BehaviorCategory } from 'nightowl-shared-types';
import { CATEGORY_COLORS } from '../../charts/d3/colorMap';
import { formatDuration } from '../../lib/utils';
import { Card } from '../ui/Card';

interface HonestLinkedInSectionProps {
  data: HonestVsLinkedInData;
}

export function HonestLinkedInSection({ data }: HonestLinkedInSectionProps) {
  const [mode, setMode] = useState<'HONEST' | 'LINKEDIN'>('HONEST');

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-text-primary">Honest vs. LinkedIn</h2>
        <div className="flex bg-bg-sunken rounded-lg p-0.5">
          <button
            onClick={() => setMode('HONEST')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              mode === 'HONEST' ? 'bg-accent text-text-inverse' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Honest
          </button>
          <button
            onClick={() => setMode('LINKEDIN')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              mode === 'LINKEDIN' ? 'bg-accent text-text-inverse' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            LinkedIn
          </button>
        </div>
      </div>

      {mode === 'HONEST' ? (
        <div className="grid grid-cols-3 gap-3">
          {(['PRODUCTIVE', 'EXPLORATORY', 'ESCAPIST'] as BehaviorCategory[]).map((cat) => (
            <Card key={cat}>
              <div className="text-center">
                <span
                  className="inline-block w-3 h-3 rounded-full mb-2"
                  style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                />
                <div className="text-xs text-text-muted mb-1">{cat.charAt(0) + cat.slice(1).toLowerCase()}</div>
                <div className="text-lg font-bold text-text-primary">
                  {formatDuration(data.honest.categorySplit[cat])}
                </div>
                <div className="text-xs text-text-muted">
                  {Math.round(data.gap[`percent${cat.charAt(0) + cat.slice(1).toLowerCase()}` as keyof typeof data.gap] as number * 100)}%
                </div>
                <div className="mt-2 space-y-1">
                  {data.honest.topDomainsByCategory[cat].slice(0, 3).map((d) => (
                    <div key={d.domain} className="text-xs text-text-secondary truncate">{d.domain}</div>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <div className="text-center py-4">
            <div className="text-xs text-text-muted mb-1">Your Productive Week</div>
            <div className="text-2xl font-bold text-text-primary mb-4">
              {formatDuration(data.linkedIn.productiveTimeMs)}
            </div>
            <div className="space-y-2">
              {data.linkedIn.achievementBlurbs.map((blurb, i) => (
                <div key={i} className="text-sm text-text-secondary" style={{ paddingLeft: '20px', textIndent: '-20px' }}>
                  <span className="text-category-productive">✓</span> {blurb}
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}