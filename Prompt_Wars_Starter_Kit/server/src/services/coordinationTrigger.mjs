import { z } from 'zod';
import { config, isAiConfigured } from '../config.mjs';
import { getDb } from '../db.mjs';

function isKnown(val) {
  if (val === null || val === undefined) return false;
  if (typeof val === 'string') {
    const s = val.trim().toLowerCase();
    return s !== '' && s !== 'unknown' && s !== 'none' && s !== 'n/a';
  }
  return true;
}

const GeminiAgentTraceSchema = z.object({
  situationSummary: z.string().min(1),
  inventoryNote: z.string().min(1),
  supplierNote: z.string().min(1),
  routeAssessment: z.string().min(1),
  dispatchNote: z.string().min(1),
  orchestratorSummary: z.string().min(1),
});

function buildDeterministicPlan(report) {
  const db = getDb();
  const inventory = db.prepare('SELECT * FROM inventory_items ORDER BY quantity_available DESC').all();
  const suppliers = db.prepare("SELECT * FROM suppliers WHERE status = 'active' ORDER BY lead_time_hours ASC").all();
  const vehicles = db.prepare("SELECT * FROM vehicles WHERE status = 'available' ORDER BY capacity_units DESC").all();

  const pop = report.affected_population || 25;
  const recommendedItems = [];

  if (isKnown(report.water_requirements)) {
    const waterStock = inventory.find((i) => i.category === 'water');
    recommendedItems.push({
      inventoryItemId: waterStock?.id ?? null,
      category: 'water',
      itemName: waterStock?.item_name || 'Drinking Water Supply',
      recommendedQty: Math.max(50, pop * 4),
      unit: waterStock?.unit || 'liters',
      availableInDepot: waterStock?.quantity_available ?? 0,
    });
  }

  if (isKnown(report.food_supplies)) {
    const foodStock = inventory.find((i) => i.category === 'food');
    recommendedItems.push({
      inventoryItemId: foodStock?.id ?? null,
      category: 'food',
      itemName: foodStock?.item_name || 'Emergency Food Kits',
      recommendedQty: Math.max(10, pop),
      unit: foodStock?.unit || 'kits',
      availableInDepot: foodStock?.quantity_available ?? 0,
    });
  }

  if (isKnown(report.medical_requirements) || isKnown(report.urgent_medical_concerns)) {
    const medStock = inventory.find((i) => i.category === 'medical');
    recommendedItems.push({
      inventoryItemId: medStock?.id ?? null,
      category: 'medical',
      itemName: medStock?.item_name || 'First-Aid & Trauma Medical Kits',
      recommendedQty: Math.max(5, Math.ceil(pop / 10)),
      unit: medStock?.unit || 'kits',
      availableInDepot: medStock?.quantity_available ?? 0,
    });
  }

  if (isKnown(report.clothing_other_supplies)) {
    const clothStock = inventory.find((i) => i.category === 'clothing' || i.category === 'shelter');
    recommendedItems.push({
      inventoryItemId: clothStock?.id ?? null,
      category: 'clothing',
      itemName: clothStock?.item_name || 'Blankets & Clothing Packs',
      recommendedQty: Math.max(10, pop),
      unit: clothStock?.unit || 'packs',
      availableInDepot: clothStock?.quantity_available ?? 0,
    });
  }

  let selectedVehicle = vehicles[0] || null;
  if (isKnown(report.urgent_medical_concerns)) {
    const medUnit = vehicles.find((v) => v.vehicle_type.toLowerCase().includes('medical'));
    if (medUnit) selectedVehicle = medUnit;
  }

  const selectedSupplier = suppliers[0] || null;
  const shortages = recommendedItems.filter((item) => item.recommendedQty > item.availableInDepot);

  const agentTrace = [
    {
      agent: 'Situation Agent',
      status: 'completed',
      finding: `Triaged ${report.emergency_type} in ${report.area_name} (severity: ${report.severity}, reported population: ${report.affected_population ?? 'unknown'}).`,
    },
    {
      agent: 'Inventory Agent',
      status: 'completed',
      finding:
        recommendedItems.length === 0
          ? 'No explicit supply categories requested yet; flagged for manual admin review.'
          : shortages.length > 0
            ? `Calculated ${recommendedItems.length} supply line(s); detected ${shortages.length} depot shortage(s) requiring supplier replenishment.`
            : `Verified sufficient simulated depot stock for all ${recommendedItems.length} requested supply line(s).`,
    },
    {
      agent: 'Supplier Agent',
      status: 'completed',
      finding: selectedSupplier
        ? `Matched standby supplier ${selectedSupplier.name} (est. lead time ${selectedSupplier.lead_time_hours}h).`
        : 'No active suppliers available.',
    },
    {
      agent: 'Route Agent',
      status: 'completed',
      finding: `Prepared corridor assessment note for ${report.area_name} (simulated routing advisory — verify live road clearance before dispatch).`,
    },
    {
      agent: 'Dispatch Agent',
      status: 'completed',
      finding: selectedVehicle
        ? `Proposed vehicle ${selectedVehicle.callsign} (${selectedVehicle.vehicle_type}). Awaiting Government Admin approval.`
        : 'No available vehicles; queued for manual fleet allocation.',
    },
    {
      agent: 'Orchestrator',
      status: 'completed',
      finding: `Unified relief proposal compiled for ${report.reference_code}. Human admin approval required before resource dispatch.`,
    },
  ];

  const routeAssessment = `Simulated route advisory to ${report.area_name}: verify local road/bridge accessibility before confirming dispatch.`;
  const summary = `Proposed relief plan for ${report.reference_code} (${report.area_name}): ${recommendedItems.length} supply line(s), proposed vehicle ${selectedVehicle?.callsign || 'TBD'}. Pending Government Admin approval.`;

  return {
    mode: 'simulated_orchestrator',
    agentTrace,
    recommendedItems,
    selectedVehicle,
    selectedSupplier,
    routeAssessment,
    summary,
  };
}

async function enrichPlanWithGemini(report, basePlan) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  const prompt = `You are the ReliefOps AI Multi-Agent Orchestrator.
Produce concise, factual coordination notes (no invented live weather/road/GPS claims; note simulated depot/fleet data honestly) for:
Report: ${JSON.stringify({
    reference: report.reference_code,
    emergencyType: report.emergency_type,
    area: report.area_name,
    population: report.affected_population,
    severity: report.severity,
    urgentMedical: report.urgent_medical_concerns,
  })}
Recommended Items: ${JSON.stringify(basePlan.recommendedItems)}
Proposed Vehicle: ${basePlan.selectedVehicle?.callsign || 'None'} (${basePlan.selectedVehicle?.vehicle_type || 'N/A'})
Proposed Supplier: ${basePlan.selectedSupplier?.name || 'None'}

Return valid JSON:
{
  "situationSummary": string,
  "inventoryNote": string,
  "supplierNote": string,
  "routeAssessment": string,
  "dispatchNote": string,
  "orchestratorSummary": string
}`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
      }),
    });
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty Gemini response');
    const parsed = GeminiAgentTraceSchema.parse(JSON.parse(text));

    return {
      ...basePlan,
      mode: 'live_gemini',
      routeAssessment: parsed.routeAssessment,
      summary: parsed.orchestratorSummary,
      agentTrace: [
        { agent: 'Situation Agent', status: 'completed', finding: parsed.situationSummary },
        { agent: 'Inventory Agent', status: 'completed', finding: parsed.inventoryNote },
        { agent: 'Supplier Agent', status: 'completed', finding: parsed.supplierNote },
        { agent: 'Route Agent', status: 'completed', finding: parsed.routeAssessment },
        { agent: 'Dispatch Agent', status: 'completed', finding: parsed.dispatchNote },
        { agent: 'Orchestrator', status: 'completed', finding: parsed.orchestratorSummary },
      ],
    };
  } finally {
    clearTimeout(timeout);
  }
}

export function triggerInitialCoordination(report) {
  const db = getDb();
  const basePlan = buildDeterministicPlan(report);
  const now = new Date().toISOString();

  const result = db
    .prepare(
      `INSERT INTO coordination_plans (
        report_id, mode, agent_trace_json, recommended_items_json,
        recommended_vehicle_id, recommended_supplier_id, route_assessment, summary, approval_status, created_at
      ) VALUES (?, 'simulated_orchestrator', ?, ?, ?, ?, ?, ?, 'pending_approval', ?)`
    )
    .run(
      report.id,
      JSON.stringify(basePlan.agentTrace),
      JSON.stringify(basePlan.recommendedItems),
      basePlan.selectedVehicle?.id ?? null,
      basePlan.selectedSupplier?.id ?? null,
      basePlan.routeAssessment,
      basePlan.summary,
      now
    );

  return {
    planId: Number(result.lastInsertRowid),
    approvalStatus: 'pending_approval',
    mode: basePlan.mode,
    summary: basePlan.summary,
    agentCount: basePlan.agentTrace.length,
  };
}

export async function runAdminCoordinationWorkflow(reportId) {
  const db = getDb();
  const report = db.prepare('SELECT * FROM emergency_reports WHERE id = ?').get(reportId);
  if (!report) return null;

  let planData = buildDeterministicPlan(report);
  if (isAiConfigured()) {
    try {
      planData = await enrichPlanWithGemini(report, planData);
    } catch {
      // Fallback gracefully to simulated_orchestrator
    }
  }

  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO coordination_plans (
        report_id, mode, agent_trace_json, recommended_items_json,
        recommended_vehicle_id, recommended_supplier_id, route_assessment, summary, approval_status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending_approval', ?)`
    )
    .run(
      report.id,
      planData.mode,
      JSON.stringify(planData.agentTrace),
      JSON.stringify(planData.recommendedItems),
      planData.selectedVehicle?.id ?? null,
      planData.selectedSupplier?.id ?? null,
      planData.routeAssessment,
      planData.summary,
      now
    );

  return {
    planId: Number(result.lastInsertRowid),
    mode: planData.mode,
    summary: planData.summary,
  };
}
