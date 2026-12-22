import { pipeline, env } from "@huggingface/transformers";
import wasm from "./node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.wasm?url";
env.allowLocalModels = false;
const settings = env.backends.onnx.wasm!;
settings.numThreads = 1;
settings.wasmPaths = { wasm: new URL(wasm, location.href).href };
async function prepare() {
  const model = await pipeline(
    "feature-extraction",
    "Xenova/all-MiniLM-L6-v2",
    {
      dtype: "q8",
      device: "wasm",
      revision: "751bff37182d3f1213fa05d7196b954e230abad9",
    },
  );
  async function encode(q: string[]) {
    return (
      await model(q, { pooling: "mean", normalize: true })
    ).tolist() as number[][];
  }
  const examples = [
    [
      "How much can I afford to repay?",
      "How much spare cash do I have after bills?",
      "What if I am short of money?",
    ],
    [
      "How can I lower credit card utilisation?",
      "Why is my usage ratio high?",
      "What is my credit utilization percentage?",
    ],
    [
      "When is my next EMI due?",
      "Which payment should I make first?",
      "Are there overdue bills?",
    ],
    [
      "My credit report has an error",
      "How do I dispute an unknown loan?",
      "Someone else’s account is on my CIBIL report",
    ],
    [
      "Will closing my oldest credit card hurt?",
      "Should I cancel a credit card?",
      "What happens to the limit if I close an account?",
    ],
    [
      "How do I improve my CIBIL score?",
      "Can you predict my score increase?",
      "What affects credit scores?",
    ],
    [
      "Should I apply for a new loan?",
      "Can I afford another EMI?",
      "Why do repeated loan applications matter?",
    ],
  ];
  const vectors = await encode(examples.flat());
  return async (q: string) => {
    const [query] = await encode([q]);
    const scores = vectors.map((v) =>
      v.reduce((n, x, i) => n + x * query[i], 0),
    );
    const best = Math.max(...scores);
    return best < 0.39 ? -1 : Math.floor(scores.indexOf(best) / 3);
  };
}
let ready: ReturnType<typeof prepare> | undefined;
export async function classify(q: string) {
  try {
    return await (
      await (ready ??= prepare())
    )(q);
  } catch (e) {
    ready = undefined;
    throw e;
  }
}
