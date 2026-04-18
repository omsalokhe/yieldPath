import { useRef, useEffect, useState, useCallback } from 'react';
import { useInference } from '../hooks/useInference';
import { normalizeGradeDistribution } from '../utils/gradeNormalizer';
import { vibrate, flashScreen, HapticPatterns } from '../utils/haptics';
import { t } from '../i18n';

const GRADE_COLORS = { 0: '#22c55e', 1: '#f59e0b', 2: '#ef4444' };
const GRADE_LABELS = { 0: 'A', 1: 'B', 2: 'C' };
const INFERENCE_INTERVAL_MS = 500;

export default function ScanCamera({ onScanComplete, commodity, totalWeight }) {
  const videoRef = useRef(null);
  const overlayRef = useRef(null);
  const [detections, setDetections] = useState([]);
  const [isCalibrating, setIsCalibrating] = useState(true);
  const [cameraError, setCameraError] = useState(false);
  const [gradeInfo, setGradeInfo] = useState(null);
  const lastInferenceTime = useRef(0);
  const animFrameRef = useRef(null);
  const allDetections = useRef([]);

  const handleResult = useCallback((newDetections) => {
    setDetections(newDetections);
    allDetections.current = newDetections;
    drawBoundingBoxes(newDetections);

    if (newDetections.length > 0) {
      const info = normalizeGradeDistribution(newDetections, totalWeight || 1000);
      setGradeInfo(info);
    }
  }, [totalWeight]);

  const { runInference, modelReady, isMock } = useInference(handleResult);

  useEffect(() => {
    startCamera();
    // Calibration period: 2 seconds
    const timer = setTimeout(() => setIsCalibrating(false), 2000);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(animFrameRef.current);
      stopCamera();
    };
  }, []);

  // Inference loop — decoupled from rendering
  useEffect(() => {
    if (!modelReady || isCalibrating) return;

    function renderLoop(timestamp) {
      animFrameRef.current = requestAnimationFrame(renderLoop);

      if (timestamp - lastInferenceTime.current < INFERENCE_INTERVAL_MS) return;
      lastInferenceTime.current = timestamp;

      const video = videoRef.current;
      if (!video || video.readyState < 2) return;

      try {
        const canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 320;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, 320, 320);
        const imageData = ctx.getImageData(0, 0, 320, 320);
        runInference(new Uint8ClampedArray(imageData.data), 320, 320);
      } catch (err) {
        // Silently handle — likely tab backgrounded
      }
    }

    animFrameRef.current = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [runInference, modelReady, isCalibrating]);

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error('[Camera] Error:', err);
      setCameraError(true);
    }
  }

  function stopCamera() {
    videoRef.current?.srcObject?.getTracks().forEach(t => t.stop());
  }

  function drawBoundingBoxes(dets) {
    const canvas = overlayRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext('2d');
    canvas.width = video.clientWidth;
    canvas.height = video.clientHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    dets.forEach(det => {
      const { x, y, width, height } = det.bbox;
      const px = x * canvas.width;
      const py = y * canvas.height;
      const pw = width * canvas.width;
      const ph = height * canvas.height;

      ctx.strokeStyle = GRADE_COLORS[det.class];
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, pw, ph);

      ctx.fillStyle = GRADE_COLORS[det.class];
      ctx.fillRect(px, py - 22, 52, 22);

      ctx.fillStyle = '#000';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(
        `${GRADE_LABELS[det.class]} ${(det.confidence * 100).toFixed(0)}%`,
        px + 4, py - 6
      );
    });
  }

  function handleCapture() {
    vibrate(HapticPatterns.SCAN_SUCCESS);
    flashScreen('#22c55e');

    const result = normalizeGradeDistribution(allDetections.current, totalWeight || 1000);
    onScanComplete?.({
      detections: allDetections.current,
      gradeDistribution: result,
      commodity,
      totalWeight_kg: totalWeight || 1000,
    });
  }

  // File upload fallback
  function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 320;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, 320, 320);
      const imageData = ctx.getImageData(0, 0, 320, 320);
      runInference(new Uint8ClampedArray(imageData.data), 320, 320);

      // Wait a moment for inference result
      setTimeout(handleCapture, 800);
    };
    img.src = URL.createObjectURL(file);
  }

  return (
    <div className="space-y-4">
      {/* Camera View */}
      <div className="relative rounded-rural overflow-hidden bg-gray-100 border border-gray-200 shadow-inner">
        {cameraError ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <span className="text-4xl mb-4">📷</span>
            <p className="text-gray-700 font-medium text-rural-base mb-4">{t('snap_instruction')}</p>
            <label className="min-h-touch min-w-touch px-tap py-3 bg-gradient-to-r from-yp-600 to-yp-500 shadow-md text-white rounded-rural font-bold text-rural-lg cursor-pointer active:scale-95 transition-all mb-4 block">
              📁 Upload Photo
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileUpload}
              />
            </label>
            {isMock && (
               <button
                 onClick={() => {
                   // Mock inference needs an array buffer to avoid crashing the worker
                   const mockCanvas = document.createElement('canvas');
                   mockCanvas.width = 320; mockCanvas.height = 320;
                   const ctx = mockCanvas.getContext('2d');
                   ctx.fillStyle = '#111'; ctx.fillRect(0,0,320,320);
                   const imageData = ctx.getImageData(0,0,320,320);
                   runInference(new Uint8ClampedArray(imageData.data), 320, 320);
                 }}
                 className="min-h-touch px-tap py-2 bg-amber-600 text-white rounded-rural font-bold text-sm active:opacity-80 transition-opacity"
               >
                 🧪 Run Demo Detection
               </button>
            )}
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full rounded-rural"
            />
            <canvas
              ref={overlayRef}
              className="absolute top-0 left-0 w-full h-full pointer-events-none"
            />
            {isCalibrating && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin w-10 h-10 border-4 border-yp-400 border-t-transparent rounded-full mx-auto mb-3"></div>
                  <p className="text-white text-rural-base font-semibold">{t('calibrating')}</p>
                </div>
              </div>
            )}
            {isMock && modelReady && (
              <div className="absolute top-2 right-2 bg-amber-600/90 text-white text-xs px-2 py-1 rounded-full">
                DEMO MODE
              </div>
            )}
          </>
        )}
      </div>

      {/* Live Grade Distribution */}
      {gradeInfo && detections.length > 0 && (
        <div className="bg-white rounded-rural p-4 animate-fade-in border border-gray-100 shadow-sm">
          <h3 className="text-gray-800 text-sm font-semibold mb-3 uppercase tracking-wider">
            {t('grade_result')}
          </h3>
          <div className="grid grid-cols-3 gap-3">
            {['A', 'B', 'C'].map((grade) => (
              <div key={grade} className="text-center">
                <div
                  className="text-rural-xl font-bold"
                  style={{ color: GRADE_COLORS[grade === 'A' ? 0 : grade === 'B' ? 1 : 2] }}
                >
                  {gradeInfo.proportions[grade]}%
                </div>
                <div className="text-gray-500 font-medium text-sm mt-1">
                  {t(`grade_${grade.toLowerCase()}`)}
                </div>
                <div className="text-gray-400 text-xs mt-1">
                  ~{gradeInfo.weights[grade]} kg
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between text-xs font-semibold text-gray-400">
            <span>R_grade: {gradeInfo.R_grade}</span>
            <span>{gradeInfo.totalDetections} items detected</span>
          </div>
        </div>
      )}

      {/* Low detection warning */}
      {gradeInfo && gradeInfo.totalDetections < 3 && gradeInfo.totalDetections > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-rural p-3 text-amber-700 font-medium text-sm flex items-center gap-2">
          ⚠️ {t('low_light_warning')}
        </div>
      )}

      {/* Capture / Complete button */}
      {detections.length > 0 && !isCalibrating && (
        <button
          onClick={handleCapture}
          className="w-full min-h-touch px-tap py-4 bg-gradient-to-r from-yp-600 to-yp-500 shadow-lg shadow-yp-500/25
                     text-white rounded-rural font-bold text-rural-lg
                     active:scale-95 transition-all animate-bounce-in
                     focus:ring-4 focus:ring-yp-500/20"
        >
          📷 Process Scan ({detections.length} items)
        </button>
      )}
    </div>
  );
}
