import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.mjs';

let dbInstance = null;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordHash(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function getDb() {
  if (dbInstance) return dbInstance;

  fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
  const db = new DatabaseSync(config.dbPath);

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'government_admin',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS emergency_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_code TEXT NOT NULL UNIQUE,
      language TEXT NOT NULL CHECK (language IN ('en', 'hi', 'te')),
      original_transcript TEXT NOT NULL,
      english_translation TEXT,
      emergency_type TEXT NOT NULL,
      area_name TEXT NOT NULL,
      affected_population INTEGER,
      food_supplies TEXT NOT NULL,
      water_requirements TEXT NOT NULL,
      medical_requirements TEXT NOT NULL,
      clothing_other_supplies TEXT NOT NULL,
      urgent_medical_concerns TEXT NOT NULL,
      additional_info TEXT NOT NULL,
      severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'moderate', 'unknown')),
      missing_fields_json TEXT NOT NULL DEFAULT '[]',
      follow_up_qa_json TEXT NOT NULL DEFAULT '[]',
      input_mode TEXT NOT NULL CHECK (input_mode IN ('voice', 'text', 'mixed')),
      extraction_mode TEXT NOT NULL CHECK (extraction_mode IN ('live_gemini', 'fallback_parser', 'manual')),
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'triaged', 'dispatched', 'resolved')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_name TEXT NOT NULL,
      category TEXT NOT NULL,
      quantity_available INTEGER NOT NULL,
      unit TEXT NOT NULL,
      warehouse_location TEXT NOT NULL,
      is_simulated INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      categories_json TEXT NOT NULL,
      location TEXT NOT NULL,
      lead_time_hours INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('active', 'standby')),
      is_simulated INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      callsign TEXT NOT NULL UNIQUE,
      vehicle_type TEXT NOT NULL,
      capacity_units INTEGER NOT NULL,
      current_location TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('available', 'assigned', 'maintenance')),
      is_simulated INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS coordination_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      report_id INTEGER NOT NULL REFERENCES emergency_reports(id) ON DELETE CASCADE,
      mode TEXT NOT NULL CHECK (mode IN ('live_gemini', 'simulated_orchestrator')),
      agent_trace_json TEXT NOT NULL,
      recommended_items_json TEXT NOT NULL,
      recommended_vehicle_id INTEGER REFERENCES vehicles(id),
      recommended_supplier_id INTEGER REFERENCES suppliers(id),
      route_assessment TEXT NOT NULL,
      summary TEXT NOT NULL,
      approval_status TEXT NOT NULL DEFAULT 'pending_approval' CHECK (approval_status IN ('pending_approval', 'approved', 'rejected')),
      reviewed_by TEXT,
      reviewed_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS deliveries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tracking_code TEXT NOT NULL UNIQUE,
      plan_id INTEGER NOT NULL REFERENCES coordination_plans(id) ON DELETE CASCADE,
      report_id INTEGER NOT NULL REFERENCES emergency_reports(id) ON DELETE CASCADE,
      vehicle_id INTEGER REFERENCES vehicles(id),
      destination_area TEXT NOT NULL,
      cargo_summary TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'dispatched' CHECK (status IN ('dispatched', 'in_transit', 'delivered', 'cancelled')),
      approved_by TEXT NOT NULL,
      dispatched_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  seedAdminUser(db);
  seedSimulatedResources(db);
  dbInstance = db;
  return db;
}

function seedAdminUser(db) {
  if (!config.adminUsername || !config.adminPassword) {
    return;
  }
  const now = new Date().toISOString();
  const existing = db.prepare('SELECT id FROM admin_users WHERE username = ?').get(config.adminUsername);
  const hash = hashPassword(config.adminPassword);
  if (!existing) {
    db.prepare('INSERT INTO admin_users (username, password_hash, role, created_at) VALUES (?, ?, ?, ?)').run(
      config.adminUsername,
      hash,
      'government_admin',
      now
    );
  } else {
    db.prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?').run(hash, existing.id);
  }
}

function seedSimulatedResources(db) {
  const now = new Date().toISOString();
  const invCount = db.prepare('SELECT COUNT(*) AS count FROM inventory_items').get().count;
  if (invCount === 0) {
    const insertInv = db.prepare(`
      INSERT INTO inventory_items (item_name, category, quantity_available, unit, warehouse_location, is_simulated, updated_at)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `);
    const starterInventory = [
      ['Drinking Water Pouches & Jerrycans', 'water', 4500, 'liters', 'Central Depot A', now],
      ['Ready-to-Eat Emergency Food Kits', 'food', 1800, 'kits', 'Central Depot A', now],
      ['First-Aid & Trauma Medical Kits', 'medical', 320, 'kits', 'Medical Hub North', now],
      ['ORS & Water Purification Tablets', 'medical', 2500, 'packs', 'Medical Hub North', now],
      ['Thermal Blankets & Dry Clothing Packs', 'clothing', 900, 'packs', 'Central Depot B', now],
      ['Temporary Tarpaulins & Shelter Kits', 'shelter', 260, 'kits', 'Central Depot B', now],
    ];
    for (const row of starterInventory) {
      insertInv.run(...row);
    }
  }

  const supCount = db.prepare('SELECT COUNT(*) AS count FROM suppliers').get().count;
  if (supCount === 0) {
    const insertSup = db.prepare(`
      INSERT INTO suppliers (name, categories_json, location, lead_time_hours, status, is_simulated)
      VALUES (?, ?, ?, ?, ?, 1)
    `);
    const starterSuppliers = [
      ['Deccan Relief Foods & Water Co. (Simulated)', JSON.stringify(['food', 'water']), 'Hyderabad Logistics Zone', 3, 'active'],
      ['MedLine Emergency Pharma (Simulated)', JSON.stringify(['medical']), 'Secunderabad Medical Park', 2, 'active'],
      ['Bharat Shelter & Textiles (Simulated)', JSON.stringify(['clothing', 'shelter']), 'Vijayawada Depot', 5, 'active'],
    ];
    for (const row of starterSuppliers) {
      insertSup.run(...row);
    }
  }

  const vehCount = db.prepare('SELECT COUNT(*) AS count FROM vehicles').get().count;
  if (vehCount === 0) {
    const insertVeh = db.prepare(`
      INSERT INTO vehicles (callsign, vehicle_type, capacity_units, current_location, status, is_simulated)
      VALUES (?, ?, ?, ?, ?, 1)
    `);
    const starterVehicles = [
      ['RO-TRK-01', 'Heavy Relief Truck (4x4)', 1200, 'Central Depot A (Simulated)', 'available'],
      ['RO-AMB-02', 'Mobile Medical Unit', 350, 'Medical Hub North (Simulated)', 'available'],
      ['RO-VAN-03', 'Rapid Supply Van', 600, 'Central Depot B (Simulated)', 'available'],
    ];
    for (const row of starterVehicles) {
      insertVeh.run(...row);
    }
  }
}
