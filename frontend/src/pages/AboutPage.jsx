import React, { useEffect, useState } from 'react';
import {
  Cpu,
  Layers,
  Target,
  ShieldCheck,
  Workflow,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Rocket,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { fetchModelInfo } from '../api/client';

const PIPELINE_STEPS = [
  { step: '01 · Input Capture', desc: 'Browser drag-and-drop JPG/PNG image or live WebRTC webcam frame capture.' },
  { step: '02 · Preprocessing', desc: 'Safe Pillow EXIF orientation correction, size/type validation, and RGB → BGR conversion.' },
  { step: '03 · YOLOv8n Inference', desc: 'Custom-trained YOLOv8 Nano weights (best.pt) predict multi-object boxes & class scores.' },
  { step: '04 · Post-Processing', desc: 'Configurable confidence & NMS IoU thresholding, plus OpenCV bounding-box annotation.' },
  { step: '05 · Segregation Engine', desc: 'Maps detected classes directly from model.names to actionable disposal & safety guidance.' },
  { step: '06 · SQLite Persistence', desc: 'Stores unique scan logs and object counts in SQLite for history, CSV export, and analytics.' },
];

export function AboutPage() {
  const [modelMeta, setModelMeta] = useState(null);

  useEffect(() => {
    fetchModelInfo()
      .then((res) => setModelMeta(res))
      .catch(() => {});
  }, []);

  const ckpt = modelMeta?.model?.checkpoint;
  const ckptMetrics = ckpt?.validation_metrics;
  const ckptEpochs = ckpt?.epoch_history || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Exhibition Header */}
      <section className="ev-hero">
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 600, background: 'rgba(255,255,255,0.15)', padding: '4px 10px', borderRadius: 999, marginBottom: 10 }}>
            <Sparkles size={14} /> AI & Image Processing / Computer Vision Project
          </div>
          <h2>About EcoVision</h2>
          <p>
            <strong>AI-Powered Smart Waste Classification and Segregation System</strong> —
            “See Waste. Sort Smart. Save the Planet.” Built with custom-trained YOLOv8, OpenCV,
            PyTorch, FastAPI, SQLite, and React for real-time automated waste recognition.
          </p>
        </div>
      </section>

      {/* Problem, Motivation, Objectives */}
      <section className="ev-grid-3">
        <div className="ev-card">
          <h3 className="ev-card-title" style={{ marginBottom: 8 }}>
            <AlertTriangle size={18} color="#b45309" /> Problem Statement
          </h3>
          <p style={{ fontSize: '0.88rem', color: '#374151', lineHeight: 1.6, margin: 0 }}>
            Improper waste segregation at the source contaminates recyclable dry streams with wet
            organics, lowers material recovery efficiency, increases landfill volume, and creates
            manual sorting hazards for sanitation workers.
          </p>
        </div>

        <div className="ev-card">
          <h3 className="ev-card-title" style={{ marginBottom: 8 }}>
            <Target size={18} color="#059669" /> Motivation & Introduction
          </h3>
          <p style={{ fontSize: '0.88rem', color: '#374151', lineHeight: 1.6, margin: 0 }}>
            Many individuals struggle to distinguish material grades such as paperboard vs. coated
            plastic or rubber vs. recyclable polymers. Computer vision offers instant, scalable visual
            identification and immediate disposal education right at the point of disposal.
          </p>
        </div>

        <div className="ev-card">
          <h3 className="ev-card-title" style={{ marginBottom: 8 }}>
            <CheckCircle2 size={18} color="#059669" /> Core Objectives
          </h3>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.86rem', color: '#374151', lineHeight: 1.6 }}>
            <li>Detect and localize multiple waste items across 7 real-world categories.</li>
            <li>Run fast local inference on both uploaded images and live webcam video.</li>
            <li>Provide accurate, non-universalized segregation guidance per category.</li>
            <li>Persist scans in SQLite for audit history, CSV export, and real-time analytics.</li>
          </ul>
        </div>
      </section>

      {/* Proposed System & Architecture */}
      <div className="ev-card">
        <div className="ev-card-header">
          <div>
            <h3 className="ev-card-title">
              <Workflow size={18} color="#059669" /> Proposed System Architecture & Processing Workflow
            </h3>
            <p className="ev-card-subtitle">
              Modular client-server vision pipeline sharing a single cached YOLOv8 inference engine
            </p>
          </div>
        </div>
        <div className="ev-pipeline">
          {PIPELINE_STEPS.map((item) => (
            <div key={item.step} className="ev-pipeline-step">
              <div className="ev-pipeline-num">{item.step}</div>
              <div style={{ fontSize: '0.83rem', color: '#374151', lineHeight: 1.5 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* AI Methodology + Model Specs */}
      <section className="ev-grid-2">
        <div className="ev-card">
          <h3 className="ev-card-title" style={{ marginBottom: 10 }}>
            <Cpu size={18} color="#059669" /> AI Methodology & YOLOv8 Architecture
          </h3>
          <p style={{ fontSize: '0.88rem', color: '#374151', lineHeight: 1.6, marginTop: 0 }}>
            EcoVision utilizes <strong>YOLOv8 Nano (yolov8n)</strong>, a single-stage anchor-free
            object detector from Ultralytics trained for <strong>50 epochs</strong> at{' '}
            <strong>640×640</strong> input resolution on the <code>trashnet-materials</code> v3
            dataset combined with campus images.
          </p>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.86rem', color: '#374151', lineHeight: 1.65 }}>
            <li><strong>Backbone:</strong> CSPDarknet-inspired C2f feature extractor capturing multi-scale edges and textures.</li>
            <li><strong>Neck:</strong> PAN-FPN multi-scale feature fusion for detecting both small caps/cans and large boxes.</li>
            <li><strong>Head:</strong> Decoupled anchor-free classification & bounding-box regression head with CIoU + DFL loss.</li>
            <li>
              <strong>Loaded Class Metadata:</strong>{' '}
              {modelMeta?.model?.class_names
                ? Object.entries(modelMeta.model.class_names)
                    .map(([k, v]) => `${v} (${k})`)
                    .join(', ')
                : 'Cardboard (0), Glass (1), Kitchen Waste (2), Metal (3), Paper (4), Plastic (5), Rubber (6)'}
            </li>
          </ul>
          {modelMeta?.model && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
              <span className="ev-badge">Weights: {modelMeta.model.model_filename} ({modelMeta.model.model_size_mb} MB)</span>
              <span className="ev-badge">Runtime Device: {modelMeta.model.device.toUpperCase()}</span>
            </div>
          )}
        </div>

        <div className="ev-card">
          <h3 className="ev-card-title" style={{ marginBottom: 10 }}>
            <Layers size={18} color="#059669" /> Technologies Used
          </h3>
          <div className="ev-tech-grid">
            <div style={{ padding: 12, background: '#f8faf9', borderRadius: 10, border: '1px solid #e2e8e4' }}>
              <strong>AI & Vision</strong>
              <div style={{ color: '#4b5563', marginTop: 4 }}>YOLOv8 (Ultralytics), PyTorch, OpenCV, NumPy, Pillow</div>
            </div>
            <div style={{ padding: 12, background: '#f8faf9', borderRadius: 10, border: '1px solid #e2e8e4' }}>
              <strong>Backend API</strong>
              <div style={{ color: '#4b5563', marginTop: 4 }}>Python 3.11, FastAPI, Uvicorn, Multipart Validation</div>
            </div>
            <div style={{ padding: 12, background: '#f8faf9', borderRadius: 10, border: '1px solid #e2e8e4' }}>
              <strong>Frontend UI</strong>
              <div style={{ color: '#4b5563', marginTop: 4 }}>React 18, Vite, Lucide Icons, Recharts</div>
            </div>
            <div style={{ padding: 12, background: '#f8faf9', borderRadius: 10, border: '1px solid #e2e8e4' }}>
              <strong>Storage & Training</strong>
              <div style={{ color: '#4b5563', marginTop: 4 }}>SQLite3 (Parameterized SQL), Roboflow, Google Colab T4</div>
            </div>
          </div>
        </div>
      </section>

      {/* Real Checkpoint Training Metrics embedded inside models/best.pt */}
      {ckptEpochs.length > 0 && (
        <div className="ev-card">
          <div className="ev-card-header">
            <div>
              <h3 className="ev-card-title">
                Loaded Model Validation Metrics (<code>models/best.pt</code> · {ckptEpochs.length} Epochs)
              </h3>
              <p className="ev-card-subtitle">
                Metrics extracted directly from your trained 7-class YOLOv8n checkpoint metadata
              </p>
            </div>
            {ckptMetrics && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span className="ev-badge">Precision: {ckptMetrics.precision}%</span>
                <span className="ev-badge">Recall: {ckptMetrics.recall}%</span>
                <span className="ev-badge">mAP@50: {ckptMetrics.map50}%</span>
                <span className="ev-badge">mAP@50-95: {ckptMetrics.map50_95}%</span>
              </div>
            )}
          </div>

          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer>
              <LineChart data={ckptEpochs} margin={{ top: 10, right: 20, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="epoch" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="precision" name="Precision (%)" stroke="#059669" dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="recall" name="Recall (%)" stroke="#0284c7" dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="map50" name="mAP@50 (%)" stroke="#b45309" dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="map50_95" name="mAP@50-95 (%)" stroke="#7c3aed" dot={false} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Advantages, Real-World Applications, Limitations, Future Enhancements */}
      <section className="ev-grid-2">
        <div className="ev-card">
          <h3 className="ev-card-title" style={{ marginBottom: 8 }}>
            <ShieldCheck size={18} color="#059669" /> Advantages & Real-World Applications
          </h3>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.86rem', color: '#374151', lineHeight: 1.65 }}>
            <li><strong>Offline-Ready Local Inference:</strong> Runs locally on a standard laptop CPU without paid cloud APIs.</li>
            <li><strong>Multi-Object Detection:</strong> Identifies multiple mixed waste items in a single camera frame or image.</li>
            <li><strong>Smart Campus & Smart Bins:</strong> Suitable for college kiosks, automated sorting conveyors, and municipal audits.</li>
            <li><strong>Educational Feedback Loop:</strong> Pairs classification directly with safe recycling and disposal guidance.</li>
          </ul>
        </div>

        <div className="ev-card">
          <h3 className="ev-card-title" style={{ marginBottom: 8 }}>
            <Rocket size={18} color="#059669" /> Limitations & Future Enhancements
          </h3>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.86rem', color: '#374151', lineHeight: 1.65 }}>
            <li>
              <strong>Current Model Validation Limitations:</strong> The 7-class <code>best.pt</code> checkpoint achieves{' '}
              {ckptMetrics ? `${ckptMetrics.map50}%` : '49.2%'} mAP@50 overall (cardboard 86.2%, rubber 55.8%, plastic 50.0%,
              kitchen waste 48.1%, glass 39.1%, paper 34.1%, metal 30.9%), so visually similar items or cluttered backgrounds
              can trigger misclassifications.
            </li>
            {modelMeta?.training?.provenance_note && (
              <li>
                <strong>Artifact Provenance Note:</strong> {modelMeta.training.provenance_note} The chart above displays the
                metrics embedded directly inside <code>models/best.pt</code>.
              </li>
            )}
            <li><strong>Dataset & Lighting Sensitivity:</strong> Increasing training samples per class (especially metal, paper, and glass) and varying backgrounds/lighting will improve field accuracy.</li>
            <li><strong>Edge Hardware Deployment:</strong> Exporting retrained weights to ONNX/TensorRT for Raspberry Pi + motorized servo smart bins.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
