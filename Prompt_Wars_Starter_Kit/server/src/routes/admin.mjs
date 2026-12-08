import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { getDb } from '../db.mjs';
import { requireAdmin } from '../auth.mjs';
import { runAdminCoordinationWorkflow } from '../services/coordinationTrigger.mjs';

const InventoryCreateSchema = z.object({
  itemName: z.string().trim().min(1).max(150),
  category: z.string().trim().min(1).max(60),
  quantityAvailable: z.number().int().nonnegative(),
  unit: z.string().trim().min(1).max(40),
  warehouseLocation: z.string().trim().min(1).max(120),
});

const InventoryUpdateSchema = z.object({
  quantityAvailable: z.number().int().nonnegative().optional(),
  warehouseLocation: z.string().trim().min(1).max(120).optional(),
});

const SupplierCreateSchema = z.object({
  name: z.string().trim().min(1).max(150),
  categories: z.array(z.string().trim().min(1)).min(1),
  location: z.string().trim().min(1).max(150),
  leadTimeHours: z.number().int().positive().max(240),
  status: z.enum(['active', 'standby']).default('active'),
});

const SupplierUpdateSchema = z.object({
  status: z.enum(['active', 'standby']).optional(),
  leadTimeHours: z.number().int().positive().max(240).optional(),
});

const VehicleCreateSchema = z.object({
  callsign: z.string().trim().min(2).max(40),
  vehicleType: z.string().trim().min(2).max(100),
  capacityUnits: z.number().int().positive(),
  currentLocation: z.string().trim().min(2).max(150),
  status: z.enum(['available', 'assigned', 'maintenance']).default('available'),
});

const VehicleUpdateSchema = z.object({
  status: z.enum(['available', 'assigned', 'maintenance']).optional(),
  currentLocation: z.string().trim().min(2).max(150).optional(),
});

export function createAdminRouter() {
  const router = express.Router();

  // Every route below requires a verified government admin session cookie
  router.use(requireAdmin);

  router.get('/overview', (_req, res) => {
    const db = getDb();
    const reports = db
      .prepare('SELECT * FROM emergency_reports ORDER BY id DESC')
      .all()
      .map((r) => ({
        ...r,
        missing_fields: JSON.parse(r.missing_fields_json || '[]'),
        follow_up_qa: JSON.parse(r.follow_up_qa_json || '[]'),
      }));

    const plans = db
      .prepare(
        `SELECT cp.*, r.reference_code AS report_reference, r.area_name AS report_area,
                r.emergency_type AS report_emergency_type, r.severity AS report_severity,
                v.callsign AS vehicle_callsign, v.vehicle_type, s.name AS supplier_name
         FROM coordination_plans cp
         LEFT JOIN emergency_reports r ON cp.report_id = r.id
         LEFT JOIN vehicles v ON cp.recommended_vehicle_id = v.id
         LEFT JOIN suppliers s ON cp.recommended_supplier_id = s.id
         ORDER BY cp.id DESC`
      )
      .all()
      .map((p) => ({
        ...p,
        agent_trace: JSON.parse(p.agent_trace_json || '[]'),
        recommended_items: JSON.parse(p.recommended_items_json || '[]'),
      }));

    const deliveries = db
      .prepare(
        `SELECT d.*, r.reference_code AS report_reference, r.emergency_type,
                v.callsign AS vehicle_callsign, v.vehicle_type
         FROM deliveries d
         LEFT JOIN emergency_reports r ON d.report_id = r.id
         LEFT JOIN vehicles v ON d.vehicle_id = v.id
         ORDER BY d.id DESC`
      )
      .all();

    const inventory = db.prepare('SELECT * FROM inventory_items ORDER BY id ASC').all();
    const suppliers = db
      .prepare('SELECT * FROM suppliers ORDER BY id ASC')
      .all()
      .map((s) => ({ ...s, categories: JSON.parse(s.categories_json || '[]') }));
    const vehicles = db.prepare('SELECT * FROM vehicles ORDER BY id ASC').all();

    return res.json({
      reports,
      coordinationPlans: plans,
      deliveries,
      inventory,
      suppliers,
      vehicles,
      simulatedNotice:
        'Starter warehouse inventory, supplier lead times, vehicle telemetry, and map area coordinates are simulated for hackathon demonstration.',
    });
  });

  // Update report triage status
  router.patch('/reports/:id/status', (req, res) => {
    const reportId = Number(req.params.id);
    const status = req.body?.status;
    if (!Number.isInteger(reportId) || !['new', 'triaged', 'dispatched', 'resolved'].includes(status)) {
      return res.status(400).json({ error: 'Valid report id and status are required.' });
    }
    const db = getDb();
    const info = db.prepare('UPDATE emergency_reports SET status = ? WHERE id = ?').run(status, reportId);
    if (info.changes === 0) return res.status(404).json({ error: 'Report not found.' });
    return res.json({ reportId, status });
  });

  // Trigger or re-run multi-agent coordination workflow
  router.post('/coordinate/:reportId', async (req, res) => {
    const reportId = Number(req.params.reportId);
    if (!Number.isInteger(reportId)) {
      return res.status(400).json({ error: 'Valid reportId is required.' });
    }
    try {
      const result = await runAdminCoordinationWorkflow(reportId);
      if (!result) return res.status(404).json({ error: 'Report not found.' });
      return res.status(201).json(result);
    } catch (error) {
      return res.status(500).json({ error: error instanceof Error ? error.message : 'Coordination failed.' });
    }
  });

  // Approve or reject proposed relief plan (atomically updates stock, vehicle, report & creates delivery record)
  router.post('/plans/:id/decision', (req, res) => {
    const planId = Number(req.params.id);
    const decision = req.body?.decision;
    if (!Number.isInteger(planId) || !['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ error: 'Valid plan id and decision (approved | rejected) are required.' });
    }

    const db = getDb();
    const plan = db.prepare('SELECT * FROM coordination_plans WHERE id = ?').get(planId);
    if (!plan) {
      return res.status(404).json({ error: 'Coordination plan not found.' });
    }
    if (plan.approval_status !== 'pending_approval') {
      return res.status(409).json({ error: `Plan is already ${plan.approval_status}.` });
    }

    const report = db.prepare('SELECT * FROM emergency_reports WHERE id = ?').get(plan.report_id);
    const recommendedItems = JSON.parse(plan.recommended_items_json || '[]');
    const now = new Date().toISOString();

    db.exec('BEGIN');
    try {
      db.prepare(
        `UPDATE coordination_plans SET approval_status = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?`
      ).run(decision, req.admin.username, now, planId);

      let trackingCode = null;

      if (decision === 'approved') {
        db.prepare(`UPDATE emergency_reports SET status = 'dispatched' WHERE id = ?`).run(plan.report_id);

        if (plan.recommended_vehicle_id) {
          db.prepare(`UPDATE vehicles SET status = 'assigned' WHERE id = ? AND status = 'available'`).run(
            plan.recommended_vehicle_id
          );
        }

        // Deduct up to available quantity in simulated inventory
        for (const item of recommendedItems) {
          if (item.inventoryItemId && Number.isFinite(item.recommendedQty)) {
            db.prepare(
              `UPDATE inventory_items
               SET quantity_available = MAX(0, quantity_available - ?), updated_at = ?
               WHERE id = ?`
            ).run(item.recommendedQty, now, item.inventoryItemId);
          }
        }

        trackingCode = `DLV-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        const cargoSummary =
          recommendedItems.length > 0
            ? recommendedItems.map((i) => `${i.recommendedQty} ${i.unit} ${i.itemName}`).join(', ')
            : 'Emergency assessment & standby kit';

        db.prepare(
          `INSERT INTO deliveries (
            tracking_code, plan_id, report_id, vehicle_id, destination_area,
            cargo_summary, status, approved_by, dispatched_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'dispatched', ?, ?, ?)`
        ).run(
          trackingCode,
          planId,
          plan.report_id,
          plan.recommended_vehicle_id ?? null,
          report?.area_name || 'Assigned Zone',
          cargoSummary,
          req.admin.username,
          now,
          now
        );
      } else {
        db.prepare(`UPDATE emergency_reports SET status = 'triaged' WHERE id = ? AND status = 'new'`).run(
          plan.report_id
        );
      }

      db.exec('COMMIT');
      return res.json({
        planId,
        approvalStatus: decision,
        trackingCode,
        reviewedBy: req.admin.username,
        reviewedAt: now,
      });
    } catch (error) {
      db.exec('ROLLBACK');
      return res.status(500).json({ error: error instanceof Error ? error.message : 'Decision update failed.' });
    }
  });

  // Update delivery tracking status
  router.patch('/deliveries/:id/status', (req, res) => {
    const deliveryId = Number(req.params.id);
    const status = req.body?.status;
    if (!Number.isInteger(deliveryId) || !['dispatched', 'in_transit', 'delivered', 'cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Valid delivery id and status are required.' });
    }
    const db = getDb();
    const delivery = db.prepare('SELECT * FROM deliveries WHERE id = ?').get(deliveryId);
    if (!delivery) return res.status(404).json({ error: 'Delivery not found.' });

    const now = new Date().toISOString();
    db.exec('BEGIN');
    try {
      db.prepare('UPDATE deliveries SET status = ?, updated_at = ? WHERE id = ?').run(status, now, deliveryId);
      if (status === 'delivered') {
        db.prepare(`UPDATE emergency_reports SET status = 'resolved' WHERE id = ?`).run(delivery.report_id);
        if (delivery.vehicle_id) {
          db.prepare(`UPDATE vehicles SET status = 'available' WHERE id = ?`).run(delivery.vehicle_id);
        }
      } else if (status === 'cancelled' && delivery.vehicle_id) {
        db.prepare(`UPDATE vehicles SET status = 'available' WHERE id = ?`).run(delivery.vehicle_id);
      }
      db.exec('COMMIT');
      return res.json({ deliveryId, status, updatedAt: now });
    } catch (error) {
      db.exec('ROLLBACK');
      return res.status(500).json({ error: error instanceof Error ? error.message : 'Update failed.' });
    }
  });

  // Inventory CRUD
  router.post('/inventory', (req, res) => {
    const parsed = InventoryCreateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid inventory item.' });
    const d = parsed.data;
    const now = new Date().toISOString();
    const info = getDb()
      .prepare(
        `INSERT INTO inventory_items (item_name, category, quantity_available, unit, warehouse_location, is_simulated, updated_at)
         VALUES (?, ?, ?, ?, ?, 0, ?)`
      )
      .run(d.itemName, d.category, d.quantityAvailable, d.unit, d.warehouseLocation, now);
    return res.status(201).json({ id: Number(info.lastInsertRowid) });
  });

  router.patch('/inventory/:id', (req, res) => {
    const id = Number(req.params.id);
    const parsed = InventoryUpdateSchema.safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid inventory update.' });
    const db = getDb();
    const existing = db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Inventory item not found.' });
    const now = new Date().toISOString();
    db.prepare('UPDATE inventory_items SET quantity_available = ?, warehouse_location = ?, updated_at = ? WHERE id = ?').run(
      parsed.data.quantityAvailable ?? existing.quantity_available,
      parsed.data.warehouseLocation ?? existing.warehouse_location,
      now,
      id
    );
    return res.json({ id });
  });

  // Supplier CRUD
  router.post('/suppliers', (req, res) => {
    const parsed = SupplierCreateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid supplier.' });
    const d = parsed.data;
    const info = getDb()
      .prepare(
        `INSERT INTO suppliers (name, categories_json, location, lead_time_hours, status, is_simulated)
         VALUES (?, ?, ?, ?, ?, 0)`
      )
      .run(d.name, JSON.stringify(d.categories), d.location, d.leadTimeHours, d.status);
    return res.status(201).json({ id: Number(info.lastInsertRowid) });
  });

  router.patch('/suppliers/:id', (req, res) => {
    const id = Number(req.params.id);
    const parsed = SupplierUpdateSchema.safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid supplier update.' });
    const db = getDb();
    const existing = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Supplier not found.' });
    db.prepare('UPDATE suppliers SET status = ?, lead_time_hours = ? WHERE id = ?').run(
      parsed.data.status ?? existing.status,
      parsed.data.leadTimeHours ?? existing.lead_time_hours,
      id
    );
    return res.json({ id });
  });

  // Vehicle CRUD
  router.post('/vehicles', (req, res) => {
    const parsed = VehicleCreateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid vehicle.' });
    const d = parsed.data;
    try {
      const info = getDb()
        .prepare(
          `INSERT INTO vehicles (callsign, vehicle_type, capacity_units, current_location, status, is_simulated)
           VALUES (?, ?, ?, ?, ?, 0)`
        )
        .run(d.callsign, d.vehicleType, d.capacityUnits, d.currentLocation, d.status);
      return res.status(201).json({ id: Number(info.lastInsertRowid) });
    } catch {
      return res.status(409).json({ error: 'Vehicle callsign already exists.' });
    }
  });

  router.patch('/vehicles/:id', (req, res) => {
    const id = Number(req.params.id);
    const parsed = VehicleUpdateSchema.safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid vehicle update.' });
    const db = getDb();
    const existing = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Vehicle not found.' });
    db.prepare('UPDATE vehicles SET status = ?, current_location = ? WHERE id = ?').run(
      parsed.data.status ?? existing.status,
      parsed.data.currentLocation ?? existing.current_location,
      id
    );
    return res.json({ id });
  });

  return router;
}
