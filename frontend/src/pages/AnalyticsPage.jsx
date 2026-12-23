import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  PieChart as PieIcon,
  TrendingUp,
  Award,
  Activity,
  RotateCcw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import { fetchAnalytics, CATEGORY_COLORS, formatCategoryName } from '../api/client';

export function AnalyticsPage({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadAnalytics = useCallback(() => {
    if (startDate && endDate && startDate > endDate) {
      setError('Start date cannot be later than end date.');
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchAnalytics({ startDate, endDate })
      .then((res) => {
        setData(res);
        setError('');
      })
      .catch((err) => setError(err.message || 'Unable to load analytics.'))
      .finally(() => setLoading(false));
  }, [startDate, endDate]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const catData = (data?.category_distribution || []).map((c) => ({
    ...c,
    label: formatCategoryName(c.category),
    fill: CATEGORY_COLORS[c.category] || '#059669',
  }));

  const nonZeroPieData = catData.filter((c) => c.count > 0);
  const sourceData = (data?.source_comparison || []).map((s) => ({
    ...s,
    label: s.source === 'webcam' ? 'Live Webcam' : 'Image Upload',
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Filter Header */}
      <div className="ev-card">
        <div className="ev-card-header" style={{ marginBottom: 0 }}>
          <div>
            <h3 className="ev-card-title">
              <BarChart3 size={19} color="#059669" /> Advanced Waste Analytics
            </h3>
            <p className="ev-card-subtitle">
              Real-time statistical insights computed directly from persisted SQLite detection records.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <input
              type="date"
              className="ev-input"
              aria-label="Analytics start date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <span style={{ color: '#6b7280', fontSize: '0.85rem' }}>to</span>
            <input
              type="date"
              className="ev-input"
              aria-label="Analytics end date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
            {(startDate || endDate) && (
              <button
                type="button"
                className="ev-btn ev-btn-outline ev-btn-sm"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
              >
                <RotateCcw size={14} /> Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {error && <div className="ev-alert ev-alert-error">{error}</div>}

      {/* KPI Row */}
      <section className="ev-grid-4">
        <div className="ev-kpi-card">
          <div className="ev-kpi-top">
            <span>Total Objects Detected</span>
            <div className="ev-kpi-icon"><BarChart3 size={18} /></div>
          </div>
          <div className="ev-kpi-value">{loading ? '—' : data?.total_objects ?? 0}</div>
          <div className="ev-kpi-meta">Across {data?.total_scans ?? 0} detection scans</div>
        </div>

        <div className="ev-kpi-card">
          <div className="ev-kpi-top">
            <span>Most Detected Category</span>
            <div className="ev-kpi-icon"><Award size={18} /></div>
          </div>
          <div className="ev-kpi-value" style={{ fontSize: '1.35rem' }}>
            {loading
              ? '—'
              : data?.most_detected_category
                ? formatCategoryName(data.most_detected_category.category)
                : 'N/A'}
          </div>
          <div className="ev-kpi-meta">
            {data?.most_detected_category
              ? `${data.most_detected_category.count} objects (${data.most_detected_category.percentage}%)`
              : 'No records in range'}
          </div>
        </div>

        <div className="ev-kpi-card">
          <div className="ev-kpi-top">
            <span>Average Confidence</span>
            <div className="ev-kpi-icon"><Activity size={18} /></div>
          </div>
          <div className="ev-kpi-value">
            {loading ? '—' : data?.total_scans > 0 ? `${data.avg_confidence.toFixed(1)}%` : 'N/A'}
          </div>
          <div className="ev-kpi-meta">Mean YOLOv8 prediction score</div>
        </div>

        <div className="ev-kpi-card">
          <div className="ev-kpi-top">
            <span>Last 7 Days Activity</span>
            <div className="ev-kpi-icon"><TrendingUp size={18} /></div>
          </div>
          <div className="ev-kpi-value">{loading ? '—' : data?.last_7_days?.objects ?? 0}</div>
          <div className="ev-kpi-meta">
            {data?.last_7_days?.scans ?? 0} scans in past 7 days
          </div>
        </div>
      </section>

      {!loading && (!data || data.total_scans === 0) ? (
        <div className="ev-card ev-empty">
          <PieIcon size={40} color="#9ca3af" />
          <h4>No Detection Data Available</h4>
          <p>
            Analytics charts populate automatically from real YOLOv8 detections stored in SQLite.
            Run an image detection or webcam snapshot first.
          </p>
          {onNavigate && (
            <button className="ev-btn ev-btn-primary" onClick={() => onNavigate('detect')}>
              Go to AI Image Detection
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Pie + Bar */}
          <section className="ev-grid-2">
            <div className="ev-card">
              <div className="ev-card-header">
                <div>
                  <h3 className="ev-card-title">Category-Wise Share (Pie Chart)</h3>
                  <p className="ev-card-subtitle">Proportional breakdown across detected waste classes</p>
                </div>
              </div>
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={nonZeroPieData}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="46%"
                      innerRadius={56}
                      outerRadius={94}
                      paddingAngle={3}
                    >
                      {nonZeroPieData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val, name, props) => [
                        `${val} objects (${props?.payload?.percentage ?? 0}%)`,
                        name,
                      ]}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="ev-card">
              <div className="ev-card-header">
                <div>
                  <h3 className="ev-card-title">Category-Wise Object Counts (Bar Chart)</h3>
                  <p className="ev-card-subtitle">Total objects detected per supported category</p>
                </div>
              </div>
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <BarChart data={catData} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={0} angle={-18} textAnchor="end" height={48} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Detected Objects" radius={[6, 6, 0, 0]}>
                      {catData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Daily Trends + Weekly & Source Comparison */}
          <section className="ev-grid-2">
            <div className="ev-card">
              <div className="ev-card-header">
                <div>
                  <h3 className="ev-card-title">Daily Detection Trends</h3>
                  <p className="ev-card-subtitle">Objects and scans recorded per day</p>
                </div>
              </div>
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <AreaChart data={data?.daily_trends || []} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="objects" name="Objects" stroke="#059669" fill="#d1fae5" strokeWidth={2} />
                    <Area type="monotone" dataKey="scans" name="Scans" stroke="#0284c7" fill="#e0f2fe" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="ev-card">
              <div className="ev-card-header">
                <div>
                  <h3 className="ev-card-title">Weekly & Source Comparison</h3>
                  <p className="ev-card-subtitle">Image Upload vs Live Webcam volume and weekly totals</p>
                </div>
              </div>
              <div style={{ width: '100%', height: 185 }}>
                <ResponsiveContainer>
                  <BarChart data={sourceData} margin={{ top: 5, right: 16, left: -12, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={0} angle={-18} textAnchor="end" height={48} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="scans" name="Scans" fill="#064e3b" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="objects" name="Objects" fill="#10b981" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {(data?.weekly_stats || []).map((w) => (
                  <span key={w.week} className="ev-badge ev-badge-neutral">
                    {w.week}: {w.objects} objects ({w.scans} scans)
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Percentage Distribution Table */}
          <div className="ev-card">
            <div className="ev-card-header">
              <div>
                <h3 className="ev-card-title">Category-Wise Percentage Distribution</h3>
                <p className="ev-card-subtitle">Complete breakdown across all 7 EcoVision classes</p>
              </div>
            </div>
            <div className="ev-table-wrap">
              <table className="ev-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Objects Detected</th>
                    <th>Share (%)</th>
                    <th>Mean Confidence</th>
                    <th style={{ width: '32%' }}>Distribution Bar</th>
                  </tr>
                </thead>
                <tbody>
                  {catData.map((row) => (
                    <tr key={row.category}>
                      <td style={{ fontWeight: 650 }}>{row.label}</td>
                      <td>{row.count}</td>
                      <td>{row.percentage.toFixed(1)}%</td>
                      <td>{row.count > 0 ? `${row.avg_confidence.toFixed(1)}%` : '—'}</td>
                      <td>
                        <div className="ev-progress-track">
                          <div
                            className="ev-progress-fill"
                            style={{ width: `${row.percentage}%`, background: row.fill }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
