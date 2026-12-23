import React, { useCallback, useEffect, useState } from 'react';
import {
  History,
  Search,
  Download,
  Trash2,
  Eye,
  X,
  ArrowUpDown,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import {
  fetchHistory,
  fetchHistoryDetail,
  deleteHistoryRecord,
  clearHistoryRecords,
  getHistoryExportUrl,
  formatCategoryName,
  CATEGORY_COLORS,
} from '../api/client';
import { SegregationGuideCard } from '../components/SegregationCard';

const CATEGORIES = [
  'all',
  'cardboard',
  'glass',
  'kitchen waste',
  'metal',
  'paper',
  'plastic',
  'rubber',
];

export function HistoryPage() {
  const [records, setRecords] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [source, setSource] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortOrder, setSortOrder] = useState('desc');

  const [detailModal, setDetailModal] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!detailModal && confirmDeleteId === null && !confirmClearAll) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setDetailModal(null);
        setConfirmDeleteId(null);
        setConfirmClearAll(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [detailModal, confirmDeleteId, confirmClearAll]);

  const hasActiveFilters = Boolean(
    search.trim() || category !== 'all' || source !== 'all' || startDate || endDate || sortOrder !== 'desc'
  );

  function resetFilters() {
    setSearch('');
    setDebouncedSearch('');
    setCategory('all');
    setSource('all');
    setStartDate('');
    setEndDate('');
    setSortOrder('desc');
  }

  const loadHistory = useCallback(() => {
    if (startDate && endDate && startDate > endDate) {
      setError('Start date cannot be later than end date.');
      setRecords([]);
      setTotalCount(0);
      setTruncated(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchHistory({
      search: debouncedSearch,
      category,
      source,
      start_date: startDate,
      end_date: endDate,
      sort_order: sortOrder,
    })
      .then((res) => {
        setRecords(res.records || []);
        setTotalCount(res.total_count ?? (res.records || []).length);
        setTruncated(Boolean(res.truncated));
        setError('');
      })
      .catch((err) => setError(err.message || 'Failed to load detection history.'))
      .finally(() => setLoading(false));
  }, [debouncedSearch, category, source, startDate, endDate, sortOrder]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  async function handleViewDetails(id) {
    try {
      const detail = await fetchHistoryDetail(id);
      setDetailModal(detail);
    } catch (err) {
      setError(err.message || 'Unable to fetch detection details.');
    }
  }

  async function handleConfirmDelete() {
    if (!confirmDeleteId) return;
    try {
      await deleteHistoryRecord(confirmDeleteId);
      setConfirmDeleteId(null);
      loadHistory();
    } catch (err) {
      setError(err.message || 'Failed to delete record.');
    }
  }

  async function handleConfirmClearAll() {
    try {
      await clearHistoryRecords();
      setConfirmClearAll(false);
      loadHistory();
    } catch (err) {
      setError(err.message || 'Failed to clear detection history.');
    }
  }

  const exportUrl = getHistoryExportUrl({
    search,
    category,
    source,
    start_date: startDate,
    end_date: endDate,
    sort_order: sortOrder,
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="ev-card">
        <div className="ev-card-header">
          <div>
            <h3 className="ev-card-title">
              <History size={19} color="#059669" /> SQLite Detection History
            </h3>
            <p className="ev-card-subtitle">
              Persistent waste detection logs stored locally in SQLite across application restarts.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a className="ev-btn ev-btn-outline ev-btn-sm" href={exportUrl} download="ecovision_detection_history.csv">
              <Download size={15} /> Export CSV
            </a>
            <button
              type="button"
              className="ev-btn ev-btn-danger ev-btn-sm"
              disabled={records.length === 0}
              onClick={() => setConfirmClearAll(true)}
            >
              <Trash2 size={15} /> Clear History
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
            <input
              type="text"
              className="ev-input"
              placeholder="Search ID or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', paddingLeft: 30 }}
            />
          </div>

          <select className="ev-select" value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === 'all' ? 'All Categories' : formatCategoryName(c)}
              </option>
            ))}
          </select>

          <select className="ev-select" value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="all">All Sources</option>
            <option value="image_upload">Image Upload</option>
            <option value="webcam">Live Webcam</option>
          </select>

          <input
            type="date"
            className="ev-input"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            title="Start Date"
          />
          <input
            type="date"
            className="ev-input"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            title="End Date"
          />

          <button
            type="button"
            className="ev-btn ev-btn-outline ev-btn-sm"
            onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
          >
            <ArrowUpDown size={14} />
            {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
          </button>

          {hasActiveFilters && (
            <button type="button" className="ev-btn ev-btn-outline ev-btn-sm" onClick={resetFilters}>
              <RotateCcw size={14} /> Reset Filters
            </button>
          )}
        </div>
        {truncated && (
          <div style={{ marginTop: 10, fontSize: '0.8rem', color: '#4b5563' }}>
            Showing {records.length} of {totalCount} matching records. Use filters or Export CSV to narrow down or download more rows.
          </div>
        )}
      </div>

      {error && (
        <div className="ev-alert ev-alert-error">
          <AlertCircle size={17} /> <span>{error}</span>
        </div>
      )}

      <div className="ev-card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 28 }}>Loading history records...</div>
        ) : records.length === 0 ? (
          <div className="ev-empty">
            <History size={34} color="#9ca3af" />
            <h4>No matching detection records</h4>
            <p>
              Run an AI image detection or capture a live webcam frame, or adjust your active filters.
            </p>
          </div>
        ) : (
          <div className="ev-table-wrap">
            <table className="ev-table">
              <thead>
                <tr>
                  <th>Detection ID</th>
                  <th>Detected Category</th>
                  <th>Confidence</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Source</th>
                  <th>Objects</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => (
                  <tr key={rec.id}>
                    <td style={{ fontWeight: 650, fontFamily: 'monospace', fontSize: '0.82rem' }}>
                      {rec.detection_uid}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontWeight: 600 }}>
                          {formatCategoryName(rec.category)}
                        </span>
                        {rec.categories_summary && (
                          <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                            {rec.categories_summary}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span
                        className="ev-badge"
                        style={{
                          borderColor: CATEGORY_COLORS[rec.category?.toLowerCase()] || '#059669',
                        }}
                      >
                        {rec.confidence.toFixed(1)}%
                      </span>
                    </td>
                    <td>{rec.detection_date}</td>
                    <td>{rec.detection_time}</td>
                    <td>
                      <span className="ev-badge ev-badge-neutral">
                        {rec.source === 'webcam' ? 'Live Webcam' : 'Image Upload'}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{rec.object_count}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="ev-btn ev-btn-outline ev-btn-sm"
                        style={{ marginRight: 6 }}
                        onClick={() => handleViewDetails(rec.id)}
                      >
                        <Eye size={14} /> Details
                      </button>
                      <button
                        type="button"
                        className="ev-btn ev-btn-danger ev-btn-sm"
                        onClick={() => setConfirmDeleteId(rec.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {detailModal && (
        <div className="ev-modal-backdrop" onClick={() => setDetailModal(null)}>
          <div className="ev-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ev-card-header">
              <div>
                <h3 className="ev-card-title">Detection Details — {detailModal.record.detection_uid}</h3>
                <p className="ev-card-subtitle">
                  {detailModal.record.detection_date} at {detailModal.record.detection_time} ·{' '}
                  {detailModal.record.source === 'webcam' ? 'Live Webcam' : 'Image Upload'}
                  {detailModal.record.image_width
                    ? ` · ${detailModal.record.image_width}×${detailModal.record.image_height}px`
                    : ''}
                </p>
              </div>
              <button className="ev-btn ev-btn-outline ev-btn-sm" onClick={() => setDetailModal(null)}>
                <X size={15} /> Close
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <h4 style={{ margin: '0 0 8px', fontSize: '0.92rem' }}>
                  Detected Objects ({detailModal.record.object_count})
                </h4>
                <div style={{ display: 'grid', gap: 8 }}>
                  {(detailModal.record.objects || []).map((obj, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '9px 12px',
                        borderRadius: 9,
                        background: '#f8faf9',
                        border: '1px solid #e2e8e4',
                        fontSize: '0.85rem',
                      }}
                    >
                      <span>
                        <strong>#{idx + 1} {formatCategoryName(obj.category)}</strong> (Class ID: {obj.class_id})
                        <span style={{ color: '#6b7280', marginLeft: 10 }}>
                          BBox: [{(obj.bbox || []).map((v) => Math.round(v)).join(', ')}]
                        </span>
                      </span>
                      <span className="ev-badge">{Number(obj.confidence).toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              </div>

              {(detailModal.segregation_recommendations || []).length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <h4 style={{ margin: 0, fontSize: '0.92rem' }}>Segregation Guidance</h4>
                  {detailModal.segregation_recommendations.map((g) => (
                    <SegregationGuideCard key={g.model_class} guide={g} compact />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Single Modal */}
      {confirmDeleteId !== null && (
        <div className="ev-modal-backdrop" onClick={() => setConfirmDeleteId(null)}>
          <div className="ev-modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 className="ev-card-title" style={{ marginBottom: 8 }}>Delete Detection Record?</h3>
            <p style={{ fontSize: '0.88rem', color: '#4b5563', margin: '0 0 18px' }}>
              This will permanently remove the selected detection record from the SQLite database.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="ev-btn ev-btn-outline ev-btn-sm" onClick={() => setConfirmDeleteId(null)}>
                Cancel
              </button>
              <button className="ev-btn ev-btn-danger ev-btn-sm" onClick={handleConfirmDelete}>
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Clear All Modal */}
      {confirmClearAll && (
        <div className="ev-modal-backdrop" onClick={() => setConfirmClearAll(false)}>
          <div className="ev-modal" style={{ maxWidth: 430 }} onClick={(e) => e.stopPropagation()}>
            <h3 className="ev-card-title" style={{ marginBottom: 8 }}>Clear All Detection History?</h3>
            <p style={{ fontSize: '0.88rem', color: '#4b5563', margin: '0 0 18px' }}>
              All stored detection scans and analytics metrics will be permanently deleted from SQLite.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="ev-btn ev-btn-outline ev-btn-sm" onClick={() => setConfirmClearAll(false)}>
                Cancel
              </button>
              <button className="ev-btn ev-btn-danger ev-btn-sm" onClick={handleConfirmClearAll}>
                Yes, Clear Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
