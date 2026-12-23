import React, { useEffect, useRef, useState } from 'react';
import {
  UploadCloud,
  Download,
  SlidersHorizontal,
  AlertCircle,
  CheckCircle2,
  ScanSearch,
  Sparkles,
  Image as ImageIcon,
  Terminal,
  Trash2,
  Loader2,
} from 'lucide-react';
import {
  detectImage,
  fetchDiagnostics,
  fetchModelInfo,
  getDemoImageUrl,
  CATEGORY_COLORS,
  formatCategoryName,
} from '../api/client';
import { SegregationGuideCard } from '../components/SegregationCard';

export function ImageDetectionPage() {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dragging, setDragging] = useState(false);
  const [confThreshold, setConfThreshold] = useState(0.25);
  const [iouThreshold, setIouThreshold] = useState(0.7);
  const [saveHistory, setSaveHistory] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState('annotated');
  const [demoImages, setDemoImages] = useState([]);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [diagnostics, setDiagnostics] = useState(null);

  useEffect(() => {
    fetchModelInfo()
      .then((info) => setDemoImages(info.demo_images || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleSelectFile(file) {
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    const ext = file.name.toLowerCase();
    if (!validTypes.includes(file.type) && !ext.endsWith('.jpg') && !ext.endsWith('.jpeg') && !ext.endsWith('.png')) {
      setError('Invalid file format. Please select a JPG, JPEG, or PNG image.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('File exceeds the 15 MB size limit.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setError('');
  }

  async function handleUseDemoImage(filename) {
    try {
      setError('');
      const response = await fetch(getDemoImageUrl(filename));
      if (!response.ok) throw new Error('Could not load sample image.');
      const blob = await response.blob();
      const file = new File([blob], filename, { type: blob.type || 'image/jpeg' });
      handleSelectFile(file);
    } catch (err) {
      setError(err.message || 'Failed to load sample image.');
    }
  }

  function handleClearImage() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    setResult(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function runDetection() {
    if (!selectedFile) {
      setError('Please upload or choose an image first.');
      return;
    }
    setLoading(true);
    setError('');
    const requestKey = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

    try {
      const response = await detectImage(selectedFile, {
        confThreshold,
        iouThreshold,
        saveHistory,
        requestKey,
      });
      setResult(response);
      setActiveTab('annotated');
      if (showDiagnostics) {
        fetchDiagnostics().then(setDiagnostics).catch(() => {});
      }
    } catch (err) {
      setError(err.message || 'Detection failed. Please verify the image and try again.');
    } finally {
      setLoading(false);
    }
  }

  function toggleDiagnostics() {
    const next = !showDiagnostics;
    setShowDiagnostics(next);
    if (next) {
      fetchDiagnostics().then(setDiagnostics).catch(() => {});
    }
  }

  function handleDownloadAnnotated() {
    if (!result?.annotated_image) return;
    const isJpeg = result.annotated_image.startsWith('data:image/jpeg');
    const outExt = isJpeg ? 'jpg' : 'png';
    const link = document.createElement('a');
    const baseName = (result.filename || 'waste').replace(/\.[^/.]+$/, '');
    link.href = result.annotated_image;
    link.download = `${baseName}_ecovision_detected.${outExt}`;
    link.click();
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="ev-split-7-5">
        {/* Left: Upload + Image Viewer */}
        <div className="ev-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="ev-card-header" style={{ marginBottom: 0 }}>
            <div>
              <h3 className="ev-card-title">
                <ScanSearch size={19} color="#059669" /> YOLOv8 Waste Image Classification
              </h3>
              <p className="ev-card-subtitle">
                Upload clean JPG, JPEG, or PNG photos for real-time detection using your trained YOLOv8 model.
              </p>
            </div>
            {result?.annotated_image && (
              <div className="ev-tabs">
                <button
                  className={`ev-tab ${activeTab === 'annotated' ? 'active' : ''}`}
                  onClick={() => setActiveTab('annotated')}
                >
                  Annotated AI Output
                </button>
                <button
                  className={`ev-tab ${activeTab === 'original' ? 'active' : ''}`}
                  onClick={() => setActiveTab('original')}
                >
                  Original Image
                </button>
              </div>
            )}
          </div>

          <div
            className={`ev-dropzone ${dragging ? 'dragging' : ''}`}
            role="button"
            tabIndex={0}
            aria-label="Upload waste image"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              if (e.dataTransfer.files?.[0]) handleSelectFile(e.dataTransfer.files[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files?.[0]) handleSelectFile(e.target.files[0]);
              }}
            />
            <UploadCloud size={34} color="#059669" style={{ marginBottom: 8 }} />
            <div style={{ fontWeight: 650, fontSize: '0.96rem', color: '#111827' }}>
              {selectedFile ? selectedFile.name : 'Drag & drop a waste image here, or click to browse'}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: 4 }}>
              Supports JPG, JPEG, PNG up to 15 MB
            </div>
          </div>

          {demoImages.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#4b5563' }}>
                  Load demo/ files:
                </span>
                {demoImages.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className="ev-btn ev-btn-outline ev-btn-sm"
                    onClick={() => handleUseDemoImage(name)}
                  >
                    <ImageIcon size={13} /> {name}
                  </button>
                ))}
              </div>
              <span style={{ fontSize: '0.74rem', color: '#6b7280' }}>
                Note: The built-in <code>demo/</code> files are pre-annotated screenshots from an earlier session; upload unannotated photos for best accuracy.
              </span>
            </div>
          )}

          {error && (
            <div className="ev-alert ev-alert-error">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}

          {(previewUrl || result?.annotated_image) && (
            <div className="ev-image-stage">
              <img
                src={
                  activeTab === 'annotated' && result?.annotated_image
                    ? result.annotated_image
                    : previewUrl
                }
                alt={activeTab === 'annotated' ? 'YOLOv8 Annotated Output' : 'Uploaded Preview'}
              />
            </div>
          )}

          {(previewUrl || result?.annotated_image) && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <span style={{ fontSize: '0.82rem', color: '#4b5563' }}>
                {result?.annotated_image
                  ? `Resolution: ${result.image_width} × ${result.image_height} px · Inference: ${result.inference_time_ms} ms`
                  : `Selected: ${selectedFile?.name || 'Image ready'}`}
              </span>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="ev-btn ev-btn-outline ev-btn-sm" onClick={handleClearImage}>
                  <Trash2 size={14} /> Clear
                </button>
                {result?.annotated_image && (
                  <button type="button" className="ev-btn ev-btn-outline ev-btn-sm" onClick={handleDownloadAnnotated}>
                    <Download size={15} /> Download Annotated
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: Controls + Results Summary */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="ev-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className="ev-card-title">
                <SlidersHorizontal size={18} color="#059669" /> Inference Controls
              </h3>
              <button type="button" className="ev-btn ev-btn-outline ev-btn-sm" onClick={toggleDiagnostics}>
                <Terminal size={13} /> {showDiagnostics ? 'Hide Diagnostics' : 'Diagnostics'}
              </button>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600, marginBottom: 6 }}>
                <span>Confidence Threshold</span>
                <span style={{ color: '#059669' }}>{Math.round(confThreshold * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.95"
                step="0.01"
                value={confThreshold}
                onChange={(e) => setConfThreshold(parseFloat(e.target.value))}
                className="ev-slider"
                aria-label="Confidence threshold"
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: '#6b7280', marginTop: 4 }}>
                <span>5% (Sensitive)</span>
                <span>25% initial test default</span>
                <span>95% (Strict)</span>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600, marginBottom: 6 }}>
                <span>NMS IoU Threshold</span>
                <span style={{ color: '#059669' }}>{Math.round(iouThreshold * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.10"
                max="0.95"
                step="0.05"
                value={iouThreshold}
                onChange={(e) => setIouThreshold(parseFloat(e.target.value))}
                className="ev-slider"
                aria-label="NMS IoU threshold"
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', color: '#374151', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={saveHistory}
                onChange={(e) => setSaveHistory(e.target.checked)}
                style={{ accentColor: '#059669', width: 16, height: 16 }}
              />
              Save detections automatically to SQLite history
            </label>

            <button
              className="ev-btn ev-btn-primary"
              onClick={runDetection}
              disabled={!selectedFile || loading}
              style={{ width: '100%' }}
            >
              {loading ? <Loader2 size={16} className="ev-spin" /> : <Sparkles size={16} />}
              {loading ? 'Running YOLOv8 Inference...' : 'Analyze Waste Image'}
            </button>
          </div>

          <div className="ev-card">
            <h3 className="ev-card-title" style={{ marginBottom: 12 }}>Detection Summary</h3>

            {!result ? (
              <div className="ev-empty" style={{ padding: '24px 12px' }}>
                <p style={{ margin: 0 }}>
                  Select an image and click <strong>Analyze Waste Image</strong> to inspect YOLOv8 detections.
                </p>
              </div>
            ) : result.total_objects === 0 ? (
              <div className="ev-alert ev-alert-warning">
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>No waste objects detected</strong> at {result.confidence_threshold}% confidence threshold.
                  Try lowering the confidence slider or uploading a clearer view of the waste item.
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div style={{ background: '#ecfdf5', padding: 12, borderRadius: 10, border: '1px solid #a7f3d0' }}>
                    <div style={{ fontSize: '0.76rem', color: '#065f46', fontWeight: 600 }}>Total Objects</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#064e3b' }}>{result.total_objects}</div>
                  </div>
                  <div style={{ background: '#f8faf9', padding: 12, borderRadius: 10, border: '1px solid #e2e8e4' }}>
                    <div style={{ fontSize: '0.76rem', color: '#4b5563', fontWeight: 600 }}>Categories Found</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#111827' }}>
                      {Object.keys(result.category_counts || {}).length}
                    </div>
                  </div>
                </div>

                {result.saved_record && (
                  <div className="ev-alert ev-alert-info" style={{ padding: '8px 12px', fontSize: '0.8rem' }}>
                    <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                    <span>Saved to History as <strong>{result.saved_record.detection_uid}</strong></span>
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {Object.entries(result.category_counts || {}).map(([cat, count]) => (
                    <span
                      key={cat}
                      className="ev-badge"
                      style={{
                        borderColor: CATEGORY_COLORS[cat.toLowerCase()] || '#059669',
                      }}
                    >
                      {formatCategoryName(cat)}: {count}
                    </span>
                  ))}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 260, overflowY: 'auto' }}>
                  {result.detections.map((det, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: '#f8faf9',
                        border: '1px solid #e2e8e4',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.86rem', fontWeight: 650 }}>
                        <span>
                          #{idx + 1} {formatCategoryName(det.category)}{' '}
                          <span style={{ color: '#6b7280', fontWeight: 500 }}>(ID: {det.class_id})</span>
                        </span>
                        <span style={{ color: '#059669' }}>{det.confidence.toFixed(1)}%</span>
                      </div>
                      <div className="ev-progress-track">
                        <div
                          className="ev-progress-fill"
                          style={{
                            width: `${Math.min(100, det.confidence)}%`,
                            background: CATEGORY_COLORS[det.category.toLowerCase()] || '#059669',
                          }}
                        />
                      </div>
                      <div style={{ fontSize: '0.73rem', color: '#6b7280', marginTop: 5 }}>
                        Box: [{det.bbox.map((v) => Math.round(v)).join(', ')}]
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Developer Model Diagnostics Drawer */}
      {showDiagnostics && diagnostics && (
        <section className="ev-card" style={{ fontSize: '0.82rem' }}>
          <div className="ev-card-header" style={{ marginBottom: 10 }}>
            <h3 className="ev-card-title" style={{ fontSize: '0.96rem' }}>
              <Terminal size={16} color="#059669" /> Developer Model Diagnostics
            </h3>
            <span className="ev-badge ev-badge-neutral">
              {diagnostics.model.model_filename} · {diagnostics.model.device.toUpperCase()}
            </span>
          </div>
          <div style={{ display: 'grid', gap: 8, color: '#374151' }}>
            <div><strong>Resolved Path:</strong> <code>{diagnostics.model.model_path}</code></div>
            <div><strong>SHA-256:</strong> <code>{diagnostics.model.model_sha256}</code></div>
            <div>
              <strong>Authoritative Class Mapping ({diagnostics.model.num_classes} classes):</strong>{' '}
              {Object.entries(diagnostics.model.class_names || {}).map(([id, name]) => (
                <span key={id} className="ev-badge ev-badge-neutral" style={{ marginRight: 6, marginTop: 4 }}>
                  {id}: {name}
                </span>
              ))}
            </div>
            {diagnostics.recent_inferences?.length > 0 && (
              <div>
                <strong>Latest Inference Logs:</strong>
                <div style={{ marginTop: 6, display: 'grid', gap: 4 }}>
                  {diagnostics.recent_inferences.slice(0, 5).map((log, i) => (
                    <div key={i} style={{ background: '#f8faf9', padding: '6px 10px', borderRadius: 8, border: '1px solid #e2e8e4', fontFamily: 'monospace', fontSize: '0.76rem' }}>
                      {log.timestamp} | {log.source} | {log.dimensions} | conf={log.conf_threshold} iou={log.iou_threshold} | {log.inference_time_ms}ms | preds={JSON.stringify(log.predictions)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Automatic Segregation Guidance */}
      {result?.segregation_recommendations?.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 className="ev-card-title" style={{ fontSize: '1.08rem' }}>
            Smart Waste Segregation Recommendations for Detected Items
          </h3>
          <div className="ev-grid-2">
            {result.segregation_recommendations.map((guide) => (
              <SegregationGuideCard key={guide.model_class} guide={guide} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
