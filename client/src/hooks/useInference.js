import { useEffect, useRef, useCallback, useState } from 'react';

/**
 * React hook wrapping the inference Web Worker lifecycle.
 * Handles model loading, inference dispatch, and clean termination.
 */
export function useInference(onResult) {
  const workerRef = useRef(null);
  const [modelReady, setModelReady] = useState(false);
  const [isMock, setIsMock] = useState(false);

  useEffect(() => {
    workerRef.current = new Worker(
      new URL('../workers/inference.worker.js', import.meta.url),
      { type: 'module' }
    );

    workerRef.current.onmessage = ({ data }) => {
      if (data.type === 'MODEL_READY') {
        setModelReady(true);
        setIsMock(data.mock);
        console.log(`[Inference] Model ready (${data.mock ? 'MOCK' : 'LIVE'} mode) ✓`);
      }
      if (data.type === 'INFERENCE_RESULT') {
        onResult(data.detections, data.mock);
      }
    };

    workerRef.current.onerror = (err) => {
      console.error('[Inference] Worker error:', err);
    };

    // Load model as soon as hook mounts
    const modelPath = import.meta.env.VITE_MODEL_PATH || '/models/yieldpath_web/model.json';
    workerRef.current.postMessage({ type: 'LOAD_MODEL', modelPath });

    return () => {
      workerRef.current?.terminate();
    };
  }, []);

  const runInference = useCallback((imageData, width, height) => {
    if (!workerRef.current) return;
    // Create a copy of the buffer to avoid detached ArrayBuffer error
    const copy = new Uint8ClampedArray(imageData);
    workerRef.current.postMessage(
      { type: 'RUN_INFERENCE', imageData: copy, width, height },
      [copy.buffer]
    );
  }, []);

  return { runInference, modelReady, isMock };
}
