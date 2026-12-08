// Content-Security-Policy for every page. A fresh nonce per request plus 'strict-dynamic' means only scripts Next
// itself emits (and what they import, e.g. the scanner's CLIP runtime) can run; injected <script> tags can't.
export function buildCsp(nonce: string, isDev = process.env.NODE_ENV !== "production") {
  const supabase = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin;
  const ws = supabase.replace(/^http/, "ws");
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'", // React style={{}} props and animation libs write inline styles
    `img-src 'self' data: blob: ${supabase}`,
    "font-src 'self' data:",
    // Scanner: CLIP model files from Hugging Face, ONNX runtime wasm from jsDelivr.
    `connect-src 'self' blob: ${supabase} ${ws} https://huggingface.co https://*.huggingface.co https://*.hf.co https://cdn.jsdelivr.net`,
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev || supabase.startsWith("http:") ? [] : ["upgrade-insecure-requests"]), // not when testing against a local http backend
  ].join("; ");
}
