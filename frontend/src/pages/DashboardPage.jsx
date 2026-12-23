import React, { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  ImagePlus,
  Layers,
  Activity,
  BarChart3,
  BookOpen,
  ArrowRight,
  ScanLine,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { fetchDashboard, CATEGORY_COLORS, formatCategoryName } from '../api/client';

export function DashboardPage({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(() => {
    setLoading(true);
    fetchDashboard()
      .then((res) => {
        setData(res);
        setError('');
      })
      .catch((err) => {
        setError(err.message || 'Unable to load dashboard metrics.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const chartData = (data?.category_distribution || []).map((item) => ({
    ...item,
    label: formatCategoryName(item.category),
    fill: CATEGORY_COLORS[item.category] || '#059669',
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Hero */}
      <section className="ev-hero">
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 600, background: 'rgba(255,255,255,0.14)', padding: '4px 10px', borderRadius: 999, marginBottom: 10 }}>
            <Sparkles size={14} /> YOLOv8n Smart Computer Vision Engine
          </div>
          <h2>EcoVision — AI-Powered Smart Waste Classification</h2>
          <p>
            See Waste. Sort Smart. Save the Planet. Analyze waste streams in real time using our custom-trained
            YOLOv8 object detection model across 7 material categories with instant segregation guidance and
            persistent analytics.
          </p>
        </div>
        <div className="ev-hero-actions">
          <button className="ev-btn ev-btn-white" onClick={() => onNavigate('detect')}>
            <ImagePlus size={17} /> Detect Waste Image
          </button>
          <button className="ev-btn ev-btn-outline-light" onClick={() => onNavigate('webcam')}>
            <Camera size={17} /> Launch Live Webcam
          </button>
        </div>
      </section>

      {error && (
        <div className="ev-alert ev-alert-error">
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <section className="ev-grid-4">
        <div className="ev-kpi-card">
          <div className="ev-kpi-top">
            <span>Total Detected Objects</span>
            <div className="ev-kpi-icon">
              <ScanLine size={18} />
            </div>
          </div>
          <div className="ev-kpi-value">{loading ? '—' : data?.total_objects ?? 0}</div>
          <div className="ev-kpi-meta">
            Across {loading ? '—' : data?.total_scans ?? 0} recorded AI scans
          </div>
        </div>

        <div className="ev-kpi-card">
          <div className="ev-kpi-top">
            <span>Supported Waste Categories</span>
            <div className="ev-kpi-icon">
              <Layers size={18} />
            </div>
          </div>
          <div className="ev-kpi-value">{data?.supported_categories_count ?? 7}</div>
          <div className="ev-kpi-meta">
            Cardboard, Glass, Kitchen, Metal, Paper, Plastic, Rubber
          </div>
        </div>

        <div className="ev-kpi-card">
          <div className="ev-kpi-top">
            <span>Average Model Confidence</span>
            <div className="ev-kpi-icon">
              <Activity size={18} />
            </div>
          </div>
          <div className="ev-kpi-value">
            {loading ? '—' : data?.total_scans > 0 ? `${data.avg_confidence.toFixed(1)}%` : 'No scans'}
          </div>
          <div className="ev-kpi-meta">
            {data?.total_scans > 0
              ? 'Calculated from stored SQLite records'
              : 'Run an image or webcam scan to log'}
          </div>
        </div>

        <div className="ev-kpi-card">
          <div className="ev-kpi-top">
            <span>Top Detected Category</span>
            <div className="ev-kpi-icon">
              <BarChart3 size={18} />
            </div>
          </div>
          <div className="ev-kpi-value" style={{ fontSize: '1.4rem' }}>
            {loading
              ? '—'
              : data?.most_detected_category
                ? formatCategoryName(data.most_detected_category.category)
                : 'No data yet'}
          </div>
          <div className="ev-kpi-meta">
            {data?.most_detected_category
              ? `${data.most_detected_category.count} objects (${data.most_detected_category.percentage}%)`
              : 'Awaiting first detection'}
          </div>
        </div>
      </section>

      {/* Quick Navigation Modules */}
      <section className="ev-grid-3">
        <div className="ev-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h3 className="ev-card-title"><ImagePlus size={18} color="#059669" /> AI Image Detection</h3>
            <p className="ev-card-subtitle">
              Upload JPG or PNG waste photos for multi-object YOLOv8 bounding boxes, confidence scores, and downloadable annotated output.
            </p>
          </div>
          <button className="ev-btn ev-btn-outline ev-btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => onNavigate('detect')}>
            Open Image Detector <ArrowRight size={14} />
          </button>
        </div>

        <div className="ev-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h3 className="ev-card-title"><Camera size={18} color="#059669" /> Live Webcam AI</h3>
            <p className="ev-card-subtitle">
              Stream live camera frames to the shared YOLOv8 engine with real-time bounding-box overlays and adjustable confidence.
            </p>
          </div>
          <button className="ev-btn ev-btn-outline ev-btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => onNavigate('webcam')}>
            Open Webcam Stream <ArrowRight size={14} />
          </button>
        </div>

        <div className="ev-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h3 className="ev-card-title"><BookOpen size={18} color="#059669" /> Smart Segregation Guide</h3>
            <p className="ev-card-subtitle">
              View actionable disposal, recycling, and handling precautions tailored to all 7 supported waste categories.
            </p>
          </div>
          <button className="ev-btn ev-btn-outline ev-btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => onNavigate('segregation')}>
            Explore Guidelines <ArrowRight size={14} />
          </button>
        </div>
      </section>

      {/* Charts + Recent Activity */}
      <section className="ev-split-7-5">
        <div className="ev-card">
          <div className="ev-card-header">
            <div>
              <h3 className="ev-card-title">Category-Wise Detection Statistics</h3>
              <p className="ev-card-subtitle">Real object counts from SQLite detection history</p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="ev-btn ev-btn-outline ev-btn-sm"
                onClick={loadDashboard}
                disabled={loading}
                aria-label="Refresh dashboard statistics"
              >
                <RefreshCw size={14} className={loading ? 'ev-spin' : ''} /> Refresh
              </button>
              <button className="ev-btn ev-btn-outline ev-btn-sm" onClick={() => onNavigate('analytics')}>
                Full Analytics <ArrowRight size={14} />
              </button>
            </div>
          </div>

          {!data || data.total_objects === 0 ? (
            <div className="ev-empty">
              <BarChart3 size={34} color="#9ca3af" />
              <h4>No detection statistics yet</h4>
              <p>Run your first AI image detection or webcam snapshot to populate category charts.</p>
              <button className="ev-btn ev-btn-primary ev-btn-sm" onClick={() => onNavigate('detect')}>
                Analyze an Image
              </button>
            </div>
          ) : (
            <div style={{ width: '100%', height: 290 }}>
              <ResponsiveContainer>
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={0} angle={-18} textAnchor="end" height={48} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Objects Detected" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="ev-card">
          <div className="ev-card-header">
            <div>
              <h3 className="ev-card-title">Recent Detections</h3>
              <p className="ev-card-subtitle">Latest logged scans in SQLite</p>
            </div>
            <button className="ev-btn ev-btn-outline ev-btn-sm" onClick={() => onNavigate('history')}>
              View History <ArrowRight size={14} />
            </button>
          </div>

          {!data || data.recent_detections.length === 0 ? (
            <div className="ev-empty">
              <ScanLine size={32} color="#9ca3af" />
              <h4>No recent scans</h4>
              <p>Saved image uploads and webcam snapshots will appear here automatically.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {data.recent_detections.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: '#f8faf9',
                    border: '1px solid #e2e8e4',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 650, fontSize: '0.88rem', color: '#111827' }}>
                      {formatCategoryName(item.category)}
                      <span style={{ color: '#6b7280', fontWeight: 500, marginLeft: 8, fontSize: '0.78rem' }}>
                        ({item.object_count} {item.object_count === 1 ? 'object' : 'objects'})
                      </span>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#6b7280' }}>
                      {item.detection_uid} · {item.detection_date} {item.detection_time} ·{' '}
                      {item.source === 'webcam' ? 'Live Webcam' : 'Image Upload'}
                    </div>
                  </div>
                  <span className="ev-badge">{item.confidence.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
