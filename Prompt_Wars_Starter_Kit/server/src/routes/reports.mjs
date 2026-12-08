import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { getDb } from '../db.mjs';
import { extractEmergencyDetails } from '../services/geminiExtractor.mjs';
import { triggerInitialCoordination } from '../services/coordinationTrigger.mjs';

const ExtractRequestSchema = z.object({
  transcript: z.string().trim().min(1, 'Please speak or type your emergency message first.').max(6000),
  language: z.enum(['en', 'hi', 'te']),
  followUpAnswers: z
    .array(
      z.object({
        field: z.string().min(1),
        question: z.string().min(1),
        answer: z.string().trim().min(1),
      })
    )
    .optional()
    .default([]),
  currentDraft: z.record(z.unknown()).nullable().optional(),
});

const SubmitReportSchema = z.object({
  language: z.enum(['en', 'hi', 'te']),
  originalTranscript: z.string().trim().min(1, 'Original emergency description is required.').max(6000),
  englishTranslation: z.string().max(6000).optional().default(''),
  emergencyType: z.string().trim().min(1).max(200),
  areaLocation: z.string().trim().min(1).max(250),
  affectedPopulation: z.number().int().nonnegative().nullable(),
  foodSupplies: z.string().trim().min(1).max(500),
  waterRequirements: z.string().trim().min(1).max(500),
  medicalRequirements: z.string().trim().min(1).max(500),
  clothingOtherSupplies: z.string().trim().min(1).max(500),
  urgentMedicalConcerns: z.string().trim().min(1).max(500),
  additionalInfo: z.string().max(1500).optional().default(''),
  severity: z.enum(['critical', 'high', 'moderate', 'unknown']).default('unknown'),
  missingFields: z.array(z.string()).optional().default([]),
  followUpAnswers: z
    .array(
      z.object({
        field: z.string(),
        question: z.string(),
        answer: z.string(),
      })
    )
    .optional()
    .default([]),
  inputMode: z.enum(['voice', 'text', 'mixed']).default('voice'),
  extractionMode: z.enum(['live_gemini', 'fallback_parser', 'manual']).default('fallback_parser'),
});

function generateReferenceCode() {
  const short = crypto.randomBytes(3).toString('hex').toUpperCase();
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `RO-${datePart}-${short}`;
}

export function createReportsRouter() {
  const router = express.Router();

  router.post('/extract', async (req, res) => {
    const parsed = ExtractRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid extraction request.',
      });
    }

    try {
      const result = await extractEmergencyDetails(parsed.data);
      return res.json(result);
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to extract emergency details.',
      });
    }
  });

  router.post('/', (req, res) => {
    const parsed = SubmitReportSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid emergency report payload.',
        details: parsed.error.issues,
      });
    }

    const data = parsed.data;
    const db = getDb();
    const referenceCode = generateReferenceCode();
    const now = new Date().toISOString();

    const insertStmt = db.prepare(`
      INSERT INTO emergency_reports (
        reference_code, language, original_transcript, english_translation,
        emergency_type, area_name, affected_population,
        food_supplies, water_requirements, medical_requirements,
        clothing_other_supplies, urgent_medical_concerns, additional_info,
        severity, missing_fields_json, follow_up_qa_json,
        input_mode, extraction_mode, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)
    `);

    const info = insertStmt.run(
      referenceCode,
      data.language,
      data.originalTranscript,
      data.englishTranslation || null,
      data.emergencyType,
      data.areaLocation,
      data.affectedPopulation,
      data.foodSupplies,
      data.waterRequirements,
      data.medicalRequirements,
      data.clothingOtherSupplies,
      data.urgentMedicalConcerns,
      data.additionalInfo,
      data.severity,
      JSON.stringify(data.missingFields),
      JSON.stringify(data.followUpAnswers),
      data.inputMode,
      data.extractionMode,
      now
    );

    const savedReport = db
      .prepare('SELECT * FROM emergency_reports WHERE id = ?')
      .get(info.lastInsertRowid);

    const coordination = triggerInitialCoordination(savedReport);

    return res.status(201).json({
      referenceCode,
      reportId: Number(info.lastInsertRowid),
      status: 'new',
      createdAt: now,
      coordination,
    });
  });

  return router;
}
