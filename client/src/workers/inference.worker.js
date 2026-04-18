/**
 * Web Worker for YOLOv8-Nano inference via TensorFlow.js.
 *
 * In MOCK MODE (when no model files exist), generates realistic
 * simulated detections for development and testing.
 */

let model = null;
let mockMode = false;

self.onmessage = async ({ data }) => {
  if (data.type === 'LOAD_MODEL') {
    try {
      // Dynamically import TensorFlow.js inside worker
      const tf = await import('@tensorflow/tfjs');

      const modelPath = data.modelPath || '/models/yieldpath_web/model.json';
      model = await tf.loadGraphModel(modelPath);

      // Warm up with a dummy tensor
      const dummy = tf.zeros([1, 320, 320, 3]);
      const warmup = model.predict(dummy);
      if (Array.isArray(warmup)) {
        warmup.forEach(t => t.dispose());
      } else {
        warmup.dispose();
      }
      dummy.dispose();

      self.postMessage({ type: 'MODEL_READY', mock: false });
    } catch (err) {
      console.warn('[Worker] Model load failed, entering MOCK mode:', err.message);
      mockMode = true;
      self.postMessage({ type: 'MODEL_READY', mock: true });
    }
  }

  if (data.type === 'RUN_INFERENCE') {
    if (mockMode) {
      // Generate realistic mock detections
      const detections = generateMockDetections();
      self.postMessage({ type: 'INFERENCE_RESULT', detections, mock: true });
      return;
    }

    if (!model) {
      self.postMessage({ type: 'INFERENCE_RESULT', detections: [], error: 'No model loaded' });
      return;
    }

    try {
      const tf = await import('@tensorflow/tfjs');
      const { imageData, width, height } = data;

      const tensor = tf.tidy(() => {
        const raw = tf.browser.fromPixels({ data: imageData, width, height });
        const resized = tf.image.resizeBilinear(raw, [320, 320]);
        const normalized = resized.div(255.0);
        return normalized.expandDims(0);
      });

      const predictions = model.predict(tensor);
      const outputArrays = Array.isArray(predictions)
        ? await Promise.all(predictions.map(p => p.array()))
        : [await predictions.array()];

      tensor.dispose();
      if (Array.isArray(predictions)) predictions.forEach(p => p.dispose());
      else predictions.dispose();

      // Parse output (format depends on model export)
      const detections = parseModelOutput(outputArrays);
      self.postMessage({ type: 'INFERENCE_RESULT', detections, mock: false });
    } catch (err) {
      console.error('[Worker] Inference error:', err);
      // Fallback to mock on error
      const detections = generateMockDetections();
      self.postMessage({ type: 'INFERENCE_RESULT', detections, mock: true });
    }
  }
};

function parseModelOutput(outputArrays) {
  const CONF_THRESHOLD = 0.45;
  const detections = [];

  try {
    // Standard YOLOv8 TF.js output: [boxes, scores, classes, numDetections]
    if (outputArrays.length >= 4) {
      const [boxes, scores, classes, numDetections] = outputArrays;
      const n = Math.round(numDetections[0]);

      for (let i = 0; i < n; i++) {
        if (scores[0][i] >= CONF_THRESHOLD) {
          const [y1, x1, y2, x2] = boxes[0][i];
          detections.push({
            class: Math.round(classes[0][i]),
            confidence: scores[0][i],
            bbox: { x: x1, y: y1, width: x2 - x1, height: y2 - y1 },
          });
        }
      }
    }
  } catch (err) {
    console.error('[Worker] Output parsing error:', err);
  }

  return detections;
}

/**
 * Generate realistic mock detections for development.
 * Simulates a crate with 8-15 produce items of varying grades.
 */
function generateMockDetections() {
  const numItems = 8 + Math.floor(Math.random() * 8); // 8-15 items
  const detections = [];

  for (let i = 0; i < numItems; i++) {
    // Distribution: ~55% Grade A, ~30% Grade B, ~15% Grade C
    const roll = Math.random();
    let gradeClass;
    if (roll < 0.55) gradeClass = 0;      // Grade A
    else if (roll < 0.85) gradeClass = 1; // Grade B
    else gradeClass = 2;                   // Grade C

    // Confidence varies by grade (A tends to be more confident)
    const baseConf = gradeClass === 0 ? 0.82 : gradeClass === 1 ? 0.72 : 0.60;
    const confidence = Math.min(0.98, baseConf + (Math.random() * 0.15 - 0.05));

    // Random bbox within frame
    const x = 0.1 + Math.random() * 0.6;
    const y = 0.1 + Math.random() * 0.6;
    const w = 0.08 + Math.random() * 0.12;
    const h = 0.08 + Math.random() * 0.12;

    detections.push({
      class: gradeClass,
      confidence: Math.round(confidence * 100) / 100,
      bbox: {
        x: Math.round(x * 1000) / 1000,
        y: Math.round(y * 1000) / 1000,
        width: Math.round(w * 1000) / 1000,
        height: Math.round(h * 1000) / 1000,
      },
    });
  }

  return detections;
}
