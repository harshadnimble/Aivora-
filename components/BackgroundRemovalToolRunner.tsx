"use client";

import { useEffect, useRef, useState } from "react";
import { Download, ImagePlus, Loader2, Scissors } from "lucide-react";

const MODEL_ID = "onnx-community/BiRefNet_lite-ONNX";

type Precision = "fp16" | "fp32";

const PRECISIONS: { id: Precision; name: string }[] = [
  { id: "fp16", name: "BiRefNet Lite · FP16 (faster, WebGPU)" },
  { id: "fp32", name: "BiRefNet Lite · FP32 (full precision)" },
];

type ProgressInfo = {
  status?: string;
  file?: string;
  progress?: number;
};

type LoadedPipeline = {
  model: (inputs: { input_image: unknown }) => Promise<{
    output_image: {
      [index: number]: {
        sigmoid: () => {
          mul: (n: number) => { to: (dtype: "uint8") => unknown };
        };
      };
    };
  }>;
  processor: (image: unknown) => Promise<{ pixel_values: unknown }>;
  RawImage: {
    fromBlob: (blob: Blob) => Promise<{
      width: number;
      height: number;
      rgba: () => {
        width: number;
        height: number;
        putAlpha: (mask: unknown) => {
          toBlob: (type?: string, quality?: number) => Promise<Blob>;
        };
      };
    }>;
    fromTensor: (
      tensor: unknown,
      channelFormat?: "CHW" | "HWC",
    ) => {
      resize: (width: number, height: number) => Promise<unknown>;
    };
  };
};

const modelCache = new Map<string, Promise<LoadedPipeline>>();

function loadBiRefNet(
  device: "webgpu" | "wasm",
  dtype: Precision,
  onProgress?: (info: ProgressInfo) => void,
): Promise<LoadedPipeline> {
  const key = `${device}:${dtype}`;
  let cached = modelCache.get(key);
  if (!cached) {
    cached = import("@huggingface/transformers").then(
      async ({ AutoModel, AutoProcessor, RawImage, env }) => {
        env.allowLocalModels = false;
        const [model, processor] = await Promise.all([
          AutoModel.from_pretrained(MODEL_ID, {
            device,
            dtype,
            progress_callback: onProgress,
          }),
          AutoProcessor.from_pretrained(MODEL_ID, {}),
        ]);
        return {
          model: model as unknown as LoadedPipeline["model"],
          processor: processor as unknown as LoadedPipeline["processor"],
          RawImage: RawImage as unknown as LoadedPipeline["RawImage"],
        };
      },
    );
    modelCache.set(key, cached);
    cached.catch(() => modelCache.delete(key));
  }
  return cached;
}

export default function BackgroundRemovalToolRunner() {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrl = useRef("");
  const resultUrl = useRef("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");
  const [precision, setPrecision] = useState<Precision>("fp16");
  const [error, setError] = useState("");

  useEffect(
    () => () => {
      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
      if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
    },
    [],
  );

  function chooseImage(next?: File) {
    if (!next) return;
    if (!/^image\/(png|jpeg|webp)$/.test(next.type)) {
      return setError("Choose a PNG, JPEG, or WebP image.");
    }
    if (next.size > 10 * 1024 * 1024) {
      return setError("Keep the image under 10 MB.");
    }
    setFile(next);
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = URL.createObjectURL(next);
    setPreview(previewUrl.current);
    if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
    resultUrl.current = "";
    setResult("");
    setError("");
  }

  async function removeBackground() {
    if (!file) return setError("Upload an image first.");
    setLoading(true);
    setLoadingStep("Loading BiRefNet_lite-ONNX…");
    setError("");

    const handleProgress = (info: ProgressInfo) => {
      if (info.status === "progress" && typeof info.progress === "number") {
        setLoadingStep(
          `Downloading BiRefNet_lite-ONNX (${Math.round(info.progress)}%)…`,
        );
      }
    };

    try {
      const hasWebGPU = typeof navigator !== "undefined" && "gpu" in navigator;
      let loaded: LoadedPipeline;

      if (hasWebGPU) {
        try {
          loaded = await loadBiRefNet("webgpu", precision, handleProgress);
        } catch {
          setLoadingStep("WebGPU unavailable, switching to WASM…");
          loaded = await loadBiRefNet("wasm", "fp32", handleProgress);
        }
      } else {
        loaded = await loadBiRefNet("wasm", "fp32", handleProgress);
      }

      setLoadingStep("Segmenting foreground on your device…");
      const image = (await loaded.RawImage.fromBlob(file)).rgba();
      const { pixel_values } = await loaded.processor(image);
      const { output_image } = await loaded.model({
        input_image: pixel_values,
      });

      const maskTensor = output_image[0].sigmoid().mul(255).to("uint8");
      const mask = await loaded.RawImage.fromTensor(maskTensor, "CHW").resize(
        image.width,
        image.height,
      );

      const cutoutBlob = await image.putAlpha(mask).toBlob("image/png");
      if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
      resultUrl.current = URL.createObjectURL(cutoutBlob);
      setResult(resultUrl.current);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not run BiRefNet_lite-ONNX in this browser.",
      );
    } finally {
      setLoading(false);
      setLoadingStep("");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="card p-5 sm:p-6">
        <p className="eyebrow mb-4">
          BiRefNet_lite-ONNX · transparent PNG
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => chooseImage(e.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            chooseImage(e.dataTransfer.files?.[0]);
          }}
          className="flex min-h-64 w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-[var(--border-strong)] bg-black/[0.02] text-sm text-[var(--muted)] hover:bg-black/[0.04]"
        >
          {preview ? (
            <img
              src={preview}
              alt="Image selected for background removal"
              className="max-h-80 w-full object-contain"
            />
          ) : (
            <>
              <ImagePlus className="mb-3 h-8 w-8" />
              <span>Drop an image here or click to browse</span>
              <span className="mt-1 text-xs text-[var(--faint)]">
                PNG, JPEG, WebP · up to 10 MB
              </span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={removeBackground}
          disabled={loading || !file}
          className="btn-ink mt-4 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Removing background…
            </>
          ) : (
            <>
              <Scissors className="h-4 w-4" /> Remove background
            </>
          )}
        </button>

        <label
          htmlFor="birefnet-precision"
          className="mb-1.5 mt-5 block text-sm font-medium"
        >
          Model precision
        </label>
        <select
          id="birefnet-precision"
          value={precision}
          onChange={(event) => setPrecision(event.target.value as Precision)}
          disabled={loading}
          className="field w-full px-3.5 py-2.5 text-sm"
        >
          {PRECISIONS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </select>

        {loading && (
          <p className="mt-3 text-sm text-[var(--muted)]">
            {loadingStep} The first run downloads BiRefNet_lite-ONNX; later runs
            use your browser cache.
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-100"
          >
            {error}
          </p>
        )}
        <p className="mt-4 text-xs text-[var(--faint)]">
          Runs{" "}
          <span className="font-medium text-[var(--muted)]">
            onnx-community/BiRefNet_lite-ONNX
          </span>{" "}
          directly in your browser via WebGPU / WASM. Images stay on your device
          with zero API charges.
        </p>
      </section>

      <section className="card flex min-h-80 flex-col p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between">
          <p className="eyebrow">Transparent result</p>
          {result && (
            <a
              href={result}
              download="background-removed.png"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium"
            >
              <Download className="h-3.5 w-3.5" /> Download PNG
            </a>
          )}
        </div>
        {result ? (
          <div className="grid flex-1 place-items-center rounded-xl bg-[linear-gradient(45deg,#eee_25%,transparent_25%),linear-gradient(-45deg,#eee_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#eee_75%),linear-gradient(-45deg,transparent_75%,#eee_75%)] bg-[length:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0] p-3">
            <img
              src={result}
              alt="Background removed, transparent PNG"
              className="max-h-[34rem] w-full object-contain"
            />
          </div>
        ) : (
          <div className="grid flex-1 place-items-center rounded-xl bg-black/[0.02] text-sm text-[var(--faint)]">
            Your cutout will appear here.
          </div>
        )}
      </section>
    </div>
  );
}
