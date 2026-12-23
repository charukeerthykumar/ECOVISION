import React from 'react';
import { Leaf, Recycle, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';

export function SegregationGuideCard({ guide, compact = false }) {
  if (!guide) return null;

  return (
    <div
      className="ev-card"
      style={{
        borderLeft: `4px solid ${guide.color || '#059669'}`,
        padding: compact ? '16px' : '20px',
      }}
    >
      <div className="ev-card-header" style={{ marginBottom: 10 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h4 style={{ margin: 0, fontSize: compact ? '0.98rem' : '1.08rem', fontWeight: 700 }}>
              {guide.display_name}
            </h4>
            <span
              className="ev-badge"
              style={{
                background: guide.badge_bg,
                color: guide.badge_text,
                borderColor: 'transparent',
              }}
            >
              {guide.stream_type}
            </span>
          </div>
          <p className="ev-card-subtitle">{guide.summary}</p>
        </div>
        <span className="ev-badge ev-badge-neutral">{guide.recyclability}</span>
      </div>

      <div style={{ display: 'grid', gap: 12, fontSize: '0.86rem', lineHeight: 1.55 }}>
        <div>
          <div style={{ fontWeight: 650, color: '#064e3b', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <CheckCircle2 size={15} /> Recommended Disposal Method
          </div>
          <div style={{ color: '#374151' }}>{guide.disposal_method}</div>
        </div>

        {!compact && (
          <>
            <div>
              <div style={{ fontWeight: 650, color: '#064e3b', marginBottom: 4 }}>
                Common Examples
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {(guide.examples || []).map((ex, idx) => (
                  <span key={idx} className="ev-badge ev-badge-neutral">
                    {ex}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontWeight: 650, color: '#064e3b', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Recycle size={15} /> Recycling Information
              </div>
              <div style={{ color: '#374151' }}>{guide.recycling_info}</div>
            </div>

            <div>
              <div style={{ fontWeight: 650, color: '#064e3b', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Leaf size={15} /> Environmental Benefits
              </div>
              <div style={{ color: '#374151' }}>{guide.environmental_benefits}</div>
            </div>

            {guide.precautions && guide.precautions.length > 0 && (
              <div>
                <div style={{ fontWeight: 650, color: '#92400e', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <AlertTriangle size={15} /> Handling Precautions
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, color: '#374151' }}>
                  {guide.precautions.map((p, idx) => (
                    <li key={idx} style={{ marginBottom: 3 }}>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        <div className="ev-alert ev-alert-info" style={{ padding: '9px 12px', fontSize: '0.8rem' }}>
          <Info size={15} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{guide.municipal_note}</span>
        </div>
      </div>
    </div>
  );
}
