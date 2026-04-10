/**
 * Carbon Savings Calculator
 * Estimates energy saved by running semantic search locally on AMD hardware
 * vs. a cloud GPU cluster.
 *
 * Key insight for AMD Slingshot judges:
 * "Intelligence per Watt" – local AMD inference at 15W TDP
 * vs. cloud GPU cluster at 300W+ per node.
 */

// ─────────────────────────────────────────────────────────────
// Constants (based on industry research)
// ─────────────────────────────────────────────────────────────

/** AMD Ryzen / Radeon mobile TDP in watts */
const AMD_LOCAL_TDP_W = 15;

/** Typical cloud GPU node power (NVIDIA A100 + host) in watts */
const CLOUD_GPU_TDP_W = 300;

/** Average network round-trip overhead per query (joules) */
const NETWORK_OVERHEAD_J = 0.5;

/** Average cloud infrastructure overhead multiplier (cooling, networking, etc.) */
const CLOUD_PUE = 1.58; // Power Usage Effectiveness

/** CO₂ intensity of US grid electricity (kg CO₂ per kWh) */
const CARBON_INTENSITY_KG_PER_KWH = 0.39;

/** Average time for a local embedding inference (seconds) */
const LOCAL_INFERENCE_TIME_S = 0.015; // 15ms on AMD with DirectML

/** Average time for a cloud API call including network (seconds) */
const CLOUD_INFERENCE_TIME_S = 0.25; // 250ms including latency

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface CarbonReport {
  /** Number of queries analyzed */
  queryCount: number;

  /** Local AMD energy consumption (Wh) */
  localEnergyWh: number;

  /** Cloud GPU energy consumption (Wh) */
  cloudEnergyWh: number;

  /** Energy saved (Wh) */
  energySavedWh: number;

  /** Percentage of energy saved */
  energySavedPercent: number;

  /** Local CO₂ emissions (grams) */
  localCarbonG: number;

  /** Cloud CO₂ emissions (grams) */
  cloudCarbonG: number;

  /** CO₂ saved (grams) */
  carbonSavedG: number;

  /** Equivalent: trees needed to offset cloud usage for a year */
  treesEquivalent: number;

  /** Cost saved (estimated cloud API costs) */
  costSavedUSD: number;

  /** Local latency (ms) */
  localLatencyMs: number;

  /** Cloud latency (ms) */
  cloudLatencyMs: number;

  /** Privacy: data never left device */
  offlinePrivacy: boolean;
}

// ─────────────────────────────────────────────────────────────
// Calculator
// ─────────────────────────────────────────────────────────────

/**
 * Calculate carbon savings for a given number of search queries.
 *
 * @param queryCount   Number of queries performed
 * @param chunksIndexed Number of code chunks in the index
 * @param actualInferenceMs Optional: actual measured inference time in ms
 */
export function calculateCarbonSavings(
  queryCount: number,
  chunksIndexed: number = 0,
  actualInferenceMs?: number
): CarbonReport {
  const localInferenceS = actualInferenceMs
    ? actualInferenceMs / 1000
    : LOCAL_INFERENCE_TIME_S;

  // ── Local AMD Energy ──
  // Energy = Power × Time
  const localTotalTimeS = queryCount * localInferenceS;
  const localEnergyWh = (AMD_LOCAL_TDP_W * localTotalTimeS) / 3600;

  // ── Cloud GPU Energy ──
  // Includes PUE overhead and network
  const cloudTotalTimeS = queryCount * CLOUD_INFERENCE_TIME_S;
  const cloudComputeWh = (CLOUD_GPU_TDP_W * cloudTotalTimeS) / 3600;
  const cloudNetworkWh = (queryCount * NETWORK_OVERHEAD_J) / 3600;
  const cloudEnergyWh = (cloudComputeWh + cloudNetworkWh) * CLOUD_PUE;

  // ── Energy Savings ──
  const energySavedWh = cloudEnergyWh - localEnergyWh;
  const energySavedPercent =
    cloudEnergyWh > 0 ? (energySavedWh / cloudEnergyWh) * 100 : 0;

  // ── Carbon Emissions ──
  const localCarbonG = localEnergyWh * CARBON_INTENSITY_KG_PER_KWH * 1000;
  const cloudCarbonG = cloudEnergyWh * CARBON_INTENSITY_KG_PER_KWH * 1000;
  const carbonSavedG = cloudCarbonG - localCarbonG;

  // ── Trees Equivalent ──
  // One tree absorbs ~22kg CO₂ per year
  const treesEquivalent = (carbonSavedG / 1000 / 22) * 365; // Annualized

  // ── Cost Savings ──
  // Estimated cloud embedding API: ~$0.0001 per 1K tokens
  const avgTokensPerQuery = 50;
  const costPerQuery = (avgTokensPerQuery / 1000) * 0.0001;
  const costSavedUSD = queryCount * costPerQuery;

  return {
    queryCount,
    localEnergyWh: round(localEnergyWh, 6),
    cloudEnergyWh: round(cloudEnergyWh, 6),
    energySavedWh: round(energySavedWh, 6),
    energySavedPercent: round(energySavedPercent, 1),
    localCarbonG: round(localCarbonG, 4),
    cloudCarbonG: round(cloudCarbonG, 4),
    carbonSavedG: round(carbonSavedG, 4),
    treesEquivalent: round(treesEquivalent, 4),
    costSavedUSD: round(costSavedUSD, 4),
    localLatencyMs: round(localInferenceS * 1000, 1),
    cloudLatencyMs: round(CLOUD_INFERENCE_TIME_S * 1000, 1),
    offlinePrivacy: true,
  };
}

/**
 * Generate a human-readable summary for the UI.
 */
export function carbonSummaryText(report: CarbonReport): string {
  return [
    `🌿 CodeLeaf Local Carbon Report`,
    `────────────────────────────────────`,
    `Queries analyzed: ${report.queryCount}`,
    ``,
    `⚡ Energy:`,
    `  Local (AMD):  ${formatEnergy(report.localEnergyWh)}`,
    `  Cloud (GPU):  ${formatEnergy(report.cloudEnergyWh)}`,
    `  Saved:        ${report.energySavedPercent}%`,
    ``,
    `🌱 Carbon:`,
    `  Local:  ${report.localCarbonG.toFixed(2)}g CO₂`,
    `  Cloud:  ${report.cloudCarbonG.toFixed(2)}g CO₂`,
    `  Saved:  ${report.carbonSavedG.toFixed(2)}g CO₂`,
    ``,
    `🔒 Privacy: 100% offline – your code never leaves your device`,
    `💰 Cloud costs avoided: $${report.costSavedUSD.toFixed(4)}`,
  ].join("\n");
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

function round(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

function formatEnergy(wh: number): string {
  if (wh < 0.001) return `${(wh * 1_000_000).toFixed(1)} µWh`;
  if (wh < 1) return `${(wh * 1000).toFixed(2)} mWh`;
  return `${wh.toFixed(4)} Wh`;
}
