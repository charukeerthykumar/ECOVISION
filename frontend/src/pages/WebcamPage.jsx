import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  VideoOff,
  Play,
  Square,
  BookmarkCheck,
  AlertCircle,
  SlidersHorizontal,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import {
  detectWebcamFrame,
  probeWebcam,
  CATEGORY_COLORS,
  formatCategoryName,
} from '../api/client';
import { SegregationGuideCard } from '../components/SegregationCard';

export function WebcamPage() {
  const videoRef = useRef(null);
  const overlayRef = useRef(null);
  const captureCanvasRef = useRef(null);
  const streamRef = useRef(null);
  const runningRef = useRef(false);
  const inFlightRef = useRef(false);
  const loopTimerRef = useRef(null);
  const lastAutoSaveRef = useRef(0);
  const latestResultRef = useRef(null);
  const errorCountRef = useRef(0);
  const confRef = useRef(0.25);
  const iouRef = useRef(0.7);
  const autoSaveRef = useRef(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const [confThreshold, setConfThreshold] = useState(0.25);
  const [iouThreshold, setIouThreshold] = useState(0.7);
  const [autoSave, setAutoSave] = useState(false);
  const [liveResult, setLiveResult] = useState(null);
  const [saveNotice, setSaveNotice] = useState('');
  const [probeStatus, setProbeStatus] = useState(null);

  useEffect(() => {
    confRef.current = confThreshold;
  }, [confThreshold]);

  useEffect(() => {
    iouRef.current = iouThreshold;
  }, [iouThreshold]);

  useEffect(() => {
    autoSaveRef.current = autoSave;
  }, [autoSave]);

  useEffect(() => {
    latestResultRef.current = liveResult;
  }, [liveResult]);

  useEffect(() => {
    function handleResize() {
      const latest = latestResultRef.current;
      if (runningRef.current && latest) {
        drawOverlay(latest.detections, latest.image_width, latest.image_height);
      }
    }
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      stopCamera();
    };
  }, []);

  /**
   * Project model bounding boxes onto the exact object-fit: contain rendered
   * rectangle inside <video> so boxes never drift due to letterboxing/pillarboxing.
   */
  function drawOverlay(detections, srcWidth, srcHeight) {
    const canvas = overlayRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const clientW = video.clientWidth || srcWidth;
    const clientH = video.clientHeight || srcHeight;
    canvas.width = clientW;
    canvas.height = clientH;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, clientW, clientH);
    if (!detections || detections.length === 0 || !srcWidth || !srcHeight) return;

    const scale = Math.min(clientW / srcWidth, clientH / srcHeight);
    const renderW = srcWidth * scale;
    const renderH = srcHeight * scale;
    const offsetX = (clientW - renderW) / 2;
    const offsetY = (clientH - renderH) / 2;

    detections.forEach((det) => {
      const [x1, y1, x2, y2] = det.bbox;
      const rx = offsetX + x1 * scale;
      const ry = offsetY + y1 * scale;
      const rw = (x2 - x1) * scale;
      const rh = (y2 - y1) * scale;
      const color = CATEGORY_COLORS[det.category.toLowerCase()] || '#059669';

      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(rx, ry, rw, rh);

      const label = `${formatCategoryName(det.category)} ${det.confidence.toFixed(1)}%`;
      ctx.font = '600 13px Inter, Segoe UI, sans-serif';
      const textWidth = ctx.measureText(label).width;
      const pillH = 22;
      const pillY = ry - pillH < offsetY ? ry : ry - pillH;

      ctx.fillStyle = color;
      ctx.fillRect(rx, pillY, textWidth + 14, pillH);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, rx + 7, pillY + 15);
    });
  }

  function scheduleNextFrame(delayMs = 180) {
    if (loopTimerRef.current) {
      clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
    if (runningRef.current) {
      loopTimerRef.current = setTimeout(processFrameLoop, delayMs);
    }
  }

  async function processFrameLoop() {
    if (!runningRef.current) return;
    const video = videoRef.current;
    if (!video || video.readyState < 2 || inFlightRef.current) {
      scheduleNextFrame(120);
      return;
    }

    inFlightRef.current = true;
    let nextDelay = 180;
    try {
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (vw > 0 && vh > 0) {
        if (!captureCanvasRef.current) {
          captureCanvasRef.current = document.createElement('canvas');
        }
        const capCanvas = captureCanvasRef.current;
        capCanvas.width = vw;
        capCanvas.height = vh;
        const ctx = capCanvas.getContext('2d');
        ctx.drawImage(video, 0, 0, vw, vh);

        const blob = await new Promise((resolve) =>
          capCanvas.toBlob(resolve, 'image/jpeg', 0.92)
        );

        if (blob && runningRef.current) {
          const now = Date.now();
          const shouldAutoSave =
            autoSaveRef.current && now - lastAutoSaveRef.current >= 5000;
          const requestKey = shouldAutoSave
            ? `webcam-auto-${Math.floor(now / 5000)}`
            : undefined;

          const res = await detectWebcamFrame(blob, {
            confThreshold: confRef.current,
            iouThreshold: iouRef.current,
            saveHistory: shouldAutoSave,
            includeAnnotated: false,
            requestKey,
          });

          if (runningRef.current) {
            if (errorCountRef.current > 0) {
              errorCountRef.current = 0;
              setError('');
            }
            setLiveResult(res);
            drawOverlay(res.detections, res.image_width, res.image_height);
            if (res.saved_record) {
              lastAutoSaveRef.current = now;
              setSaveNotice(`Auto-logged ${res.saved_record.detection_uid}`);
            }
          }
        }
      }
    } catch (err) {
      if (runningRef.current) {
        errorCountRef.current += 1;
        setError(err.message || 'Live frame inference encountered an error.');
        nextDelay = Math.min(2000, 350 * errorCountRef.current);
      }
    } finally {
      inFlightRef.current = false;
      scheduleNextFrame(nextDelay);
    }
  }

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError(
        'Browser camera API is unavailable. Use a modern browser on localhost/HTTPS, or run standalone webcam.py.'
      );
      return;
    }

    setStarting(true);
    setError('');
    setSaveNotice('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      runningRef.current = true;
      setCameraActive(true);
      processFrameLoop();
    } catch (err) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError(
          'Camera permission was denied. Allow camera access in your browser address bar and click Start Camera again.'
        );
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setError('No webcam device was detected on this system.');
      } else if (err.name === 'NotReadableError') {
        setError('Webcam is currently in use by another application. Close other camera apps and retry.');
      } else {
        setError(err.message || 'Unable to access webcam.');
      }
      stopCamera();
    } finally {
      setStarting(false);
    }
  }

  function stopCamera() {
    runningRef.current = false;
    inFlightRef.current = false;
    errorCountRef.current = 0;
    if (loopTimerRef.current) {
      clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (overlayRef.current) {
      const ctx = overlayRef.current.getContext('2d');
      ctx?.clearRect(0, 0, overlayRef.current.width, overlayRef.current.height);
    }
    setCameraActive(false);
  }

  async function captureAndSaveSnapshot() {
    const video = videoRef.current;
    if (!video || !cameraActive || video.readyState < 2) return;
    try {
      const capCanvas = captureCanvasRef.current || document.createElement('canvas');
      capCanvas.width = video.videoWidth;
      capCanvas.height = video.videoHeight;
      capCanvas.getContext('2d').drawImage(video, 0, 0);
      const blob = await new Promise((resolve) => capCanvas.toBlob(resolve, 'image/jpeg', 0.94));
      if (!blob) return;

      const requestKey = `webcam-snap-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const res = await detectWebcamFrame(blob, {
        confThreshold,
        iouThreshold,
        saveHistory: true,
        includeAnnotated: false,
        requestKey,
      });
      setLiveResult(res);
      drawOverlay(res.detections, res.image_width, res.image_height);
      if (res.saved_record) {
        setSaveNotice(`Saved snapshot ${res.saved_record.detection_uid} to SQLite history.`);
      } else {
        setSaveNotice('Snapshot analyzed: no waste detected above current confidence threshold.');
      }
    } catch (err) {
      setError(err.message || 'Failed to save snapshot.');
    }
  }

  async function handleProbeLocalCamera() {
    try {
      const status = await probeWebcam(0);
      setProbeStatus(status);
    } catch (err) {
      setProbeStatus({ available: false, message: err.message });
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="ev-split-7-5">
        {/* Camera Feed */}
        <div className="ev-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="ev-card-header" style={{ marginBottom: 0 }}>
            <div>
              <h3 className="ev-card-title">
                <Camera size={19} color="#059669" /> Live Webcam AI Detection
                {cameraActive && (
                  <span className="ev-live-pill">
                    <span className="ev-live-pill-dot" /> Live
                  </span>
                )}
              </h3>
              <p className="ev-card-subtitle">
                Non-blocking real-time YOLOv8 inference using the shared detection engine.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {!cameraActive ? (
                <button className="ev-btn ev-btn-primary" onClick={startCamera} disabled={starting}>
                  <Play size={16} /> {starting ? 'Starting Camera...' : 'Start Camera'}
                </button>
              ) : (
                <>
                  <button className="ev-btn ev-btn-outline" onClick={captureAndSaveSnapshot}>
                    <BookmarkCheck size={16} /> Capture & Save
                  </button>
                  <button className="ev-btn ev-btn-danger" onClick={stopCamera}>
                    <Square size={16} /> Stop Camera
                  </button>
                </>
              )}
            </div>
          </div>

          {error && (
            <div className="ev-alert ev-alert-error">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          {saveNotice && (
            <div className="ev-alert ev-alert-info">
              <CheckCircle2 size={17} style={{ flexShrink: 0 }} />
              <span>{saveNotice}</span>
            </div>
          )}

          <div className="ev-webcam-stage">
            <div className="ev-webcam-video-wrap" style={{ display: cameraActive ? 'flex' : 'none' }}>
              <video ref={videoRef} playsInline muted />
              <canvas ref={overlayRef} className="ev-webcam-canvas" />
            </div>
            {!cameraActive && (
              <div style={{ textAlign: 'center', color: '#cbd5e1', padding: 32 }}>
                <VideoOff size={42} style={{ marginBottom: 10, opacity: 0.75 }} />
                <div style={{ fontWeight: 600, fontSize: '1rem', color: '#f8fafc' }}>
                  Camera Preview Stopped
                </div>
                <p style={{ fontSize: '0.84rem', color: '#94a3b8', maxWidth: 380, margin: '6px auto 0' }}>
                  Click <strong>Start Camera</strong> to grant webcam permission and begin live waste classification.
                </p>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, fontSize: '0.8rem', color: '#4b5563' }}>
            <span>
              {cameraActive && liveResult
                ? `Live Inference: ${liveResult.inference_time_ms} ms · Frame ${liveResult.image_width}×${liveResult.image_height}`
                : 'Initial threshold set to 25% for testing (adjustable).'}
            </span>
            <button type="button" className="ev-btn ev-btn-outline ev-btn-sm" onClick={handleProbeLocalCamera}>
              Check Hardware Camera
            </button>
          </div>

          {probeStatus && (
            <div className={`ev-alert ${probeStatus.available ? 'ev-alert-info' : 'ev-alert-warning'}`} style={{ fontSize: '0.82rem' }}>
              <span>
                <strong>OpenCV Probe:</strong> {probeStatus.message}
                {probeStatus.resolution ? ` (${probeStatus.resolution})` : ''}
              </span>
            </div>
          )}
        </div>

        {/* Right: Controls + Live Detections */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="ev-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 className="ev-card-title">
              <SlidersHorizontal size={18} color="#059669" /> Stream Settings
            </h3>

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
                aria-label="Webcam confidence threshold"
              />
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
                aria-label="Webcam NMS IoU threshold"
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#374151', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={autoSave}
                onChange={(e) => setAutoSave(e.target.checked)}
                style={{ accentColor: '#059669', width: 16, height: 16 }}
              />
              Auto-log detected frames to SQLite (5s cooldown)
            </label>
          </div>

          <div className="ev-card">
            <div className="ev-card-header" style={{ marginBottom: 12 }}>
              <h3 className="ev-card-title">
                <Activity size={18} color="#059669" /> Live Detection Summary
              </h3>
              <span className="ev-badge">
                {liveResult ? `${liveResult.total_objects} detected` : 'Idle'}
              </span>
            </div>

            {!cameraActive ? (
              <div className="ev-empty" style={{ padding: '20px 10px' }}>
                <p style={{ margin: 0 }}>Start the camera to see real-time waste detections here.</p>
              </div>
            ) : !liveResult || liveResult.total_objects === 0 ? (
              <div className="ev-empty" style={{ padding: '20px 10px' }}>
                <p style={{ margin: 0 }}>
                  Point the camera at a waste item (or lower the confidence slider from {Math.round(confThreshold * 100)}%).
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {Object.entries(liveResult.category_counts || {}).map(([cat, cnt]) => (
                    <span key={cat} className="ev-badge">
                      {formatCategoryName(cat)}: {cnt}
                    </span>
                  ))}
                </div>

                {liveResult.detections.map((det, idx) => (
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
                    }}
                  >
                    <span style={{ fontWeight: 650, fontSize: '0.88rem' }}>
                      {formatCategoryName(det.category)}{' '}
                      <span style={{ color: '#6b7280', fontWeight: 500, fontSize: '0.78rem' }}>
                        (ID: {det.class_id})
                      </span>
                    </span>
                    <span
                      className="ev-badge"
                      style={{
                        background: '#ecfdf5',
                        color: CATEGORY_COLORS[det.category.toLowerCase()] || '#047857',
                      }}
                    >
                      {det.confidence.toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {liveResult?.segregation_recommendations?.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 className="ev-card-title" style={{ fontSize: '1.05rem' }}>
            Live Smart Segregation Guidance
          </h3>
          <div className="ev-grid-2">
            {liveResult.segregation_recommendations.map((guide) => (
              <SegregationGuideCard key={guide.model_class} guide={guide} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
