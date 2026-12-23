import React, { useEffect, useState } from 'react';
import { BookOpen, Search, Info } from 'lucide-react';
import { fetchSegregationGuides } from '../api/client';
import { SegregationGuideCard } from '../components/SegregationCard';

export function SegregationPage() {
  const [guides, setGuides] = useState([]);
  const [selectedClass, setSelectedClass] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    fetchSegregationGuides()
      .then((res) => {
        setGuides(res.categories || []);
        setError('');
      })
      .catch((err) => setError(err.message || 'Unable to load segregation guide.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = guides.filter((g) => {
    if (selectedClass !== 'all' && g.model_class !== selectedClass) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      g.display_name.toLowerCase().includes(q) ||
      g.stream_type.toLowerCase().includes(q) ||
      g.summary.toLowerCase().includes(q) ||
      (g.examples || []).some((ex) => ex.toLowerCase().includes(q))
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="ev-card">
        <div className="ev-card-header" style={{ marginBottom: 12 }}>
          <div>
            <h3 className="ev-card-title">
              <BookOpen size={19} color="#059669" /> Smart Waste Segregation Assistant
            </h3>
            <p className="ev-card-subtitle">
              Actionable disposal, recycling, environmental benefit, and safety guidance for all 7 YOLOv8 waste classes.
            </p>
          </div>
          <div style={{ position: 'relative', minWidth: 240 }}>
            <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
            <input
              type="text"
              className="ev-input"
              placeholder="Search material or waste item..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ paddingLeft: 32, width: '100%' }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          <button
            type="button"
            className={`ev-btn ev-btn-sm ${selectedClass === 'all' ? 'ev-btn-primary' : 'ev-btn-outline'}`}
            onClick={() => setSelectedClass('all')}
          >
            All 7 Categories
          </button>
          {guides.map((g) => (
            <button
              key={g.model_class}
              type="button"
              className={`ev-btn ev-btn-sm ${selectedClass === g.model_class ? 'ev-btn-primary' : 'ev-btn-outline'}`}
              onClick={() => setSelectedClass(g.model_class)}
            >
              {g.display_name}
            </button>
          ))}
        </div>

        <div className="ev-alert ev-alert-info">
          <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            <strong>Municipal Rule Notice:</strong> Waste-bin color standards (e.g., green/blue/black/yellow) and
            curbside acceptance vary across cities, states, and campuses. EcoVision provides material-stream guidance
            rather than universal bin-color assumptions—always confirm with your local municipal authority.
          </span>
        </div>
      </div>

      {error && <div className="ev-alert ev-alert-error">{error}</div>}

      {loading ? (
        <div className="ev-card">Loading segregation guidance...</div>
      ) : filtered.length === 0 ? (
        <div className="ev-card ev-empty">
          <h4>No matching waste categories</h4>
          <p>Try clearing your search query or selecting All 7 Categories.</p>
        </div>
      ) : (
        <div className={filtered.length === 1 ? '' : 'ev-grid-2'}>
          {filtered.map((guide) => (
            <SegregationGuideCard key={guide.model_class} guide={guide} />
          ))}
        </div>
      )}
    </div>
  );
}
