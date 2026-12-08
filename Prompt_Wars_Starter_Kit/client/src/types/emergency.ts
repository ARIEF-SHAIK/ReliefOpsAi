export type SupportedLanguage = 'en' | 'hi' | 'te';

export type SeverityLevel = 'critical' | 'high' | 'moderate' | 'unknown';

export type ExtractionMode = 'live_gemini' | 'fallback_parser' | 'manual';

export type ReportStatus = 'new' | 'triaged' | 'dispatched' | 'resolved';

export interface FollowUpQuestion {
  field: string;
  question: string;
}

export interface FollowUpAnswer {
  field: string;
  question: string;
  answer: string;
}

export interface ExtractedEmergencyReport {
  emergencyType: string;
  areaLocation: string;
  affectedPopulation: number | null;
  foodSupplies: string;
  waterRequirements: string;
  medicalRequirements: string;
  clothingOtherSupplies: string;
  urgentMedicalConcerns: string;
  additionalInfo: string;
  severity: SeverityLevel;
  englishTranslation: string;
  missingFields: string[];
  followUpQuestions: FollowUpQuestion[];
}

export interface ExtractionResponse {
  extracted: ExtractedEmergencyReport;
  extractionMode: ExtractionMode;
  modelName: string;
  fallbackReason: string | null;
}

export interface SubmissionReceipt {
  referenceCode: string;
  reportId: number;
  status: string;
  createdAt: string;
  coordination: {
    planId: number;
    approvalStatus: string;
    mode: string;
    summary: string;
    agentCount: number;
  };
}

export interface AdminReportRecord {
  id: number;
  reference_code: string;
  language: SupportedLanguage;
  original_transcript: string;
  english_translation: string | null;
  emergency_type: string;
  area_name: string;
  affected_population: number | null;
  food_supplies: string;
  water_requirements: string;
  medical_requirements: string;
  clothing_other_supplies: string;
  urgent_medical_concerns: string;
  additional_info: string;
  severity: SeverityLevel;
  missing_fields: string[];
  follow_up_qa: FollowUpAnswer[];
  input_mode: string;
  extraction_mode: ExtractionMode;
  status: ReportStatus;
  created_at: string;
}

export interface CoordinationPlanRecord {
  id: number;
  report_id: number;
  report_reference?: string;
  report_area?: string;
  report_emergency_type?: string;
  report_severity?: SeverityLevel;
  mode: string;
  agent_trace: { agent: string; status: string; finding: string }[];
  recommended_items: {
    inventoryItemId?: number | null;
    category: string;
    itemName: string;
    recommendedQty: number;
    unit: string;
    availableInDepot: number;
  }[];
  recommended_vehicle_id: number | null;
  recommended_supplier_id: number | null;
  vehicle_callsign: string | null;
  vehicle_type: string | null;
  supplier_name: string | null;
  route_assessment: string;
  summary: string;
  approval_status: 'pending_approval' | 'approved' | 'rejected';
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface DeliveryRecord {
  id: number;
  tracking_code: string;
  plan_id: number;
  report_id: number;
  report_reference?: string;
  emergency_type?: string;
  vehicle_id: number | null;
  vehicle_callsign?: string | null;
  vehicle_type?: string | null;
  destination_area: string;
  cargo_summary: string;
  status: 'dispatched' | 'in_transit' | 'delivered' | 'cancelled';
  approved_by: string;
  dispatched_at: string;
  updated_at: string;
}

export interface InventoryItemRecord {
  id: number;
  item_name: string;
  category: string;
  quantity_available: number;
  unit: string;
  warehouse_location: string;
  is_simulated: number;
  updated_at: string;
}

export interface SupplierRecord {
  id: number;
  name: string;
  categories: string[];
  location: string;
  lead_time_hours: number;
  status: 'active' | 'standby';
  is_simulated: number;
}

export interface VehicleRecord {
  id: number;
  callsign: string;
  vehicle_type: string;
  capacity_units: number;
  current_location: string;
  status: 'available' | 'assigned' | 'maintenance';
  is_simulated: number;
}

export interface AdminOverviewData {
  reports: AdminReportRecord[];
  coordinationPlans: CoordinationPlanRecord[];
  deliveries: DeliveryRecord[];
  inventory: InventoryItemRecord[];
  suppliers: SupplierRecord[];
  vehicles: VehicleRecord[];
  simulatedNotice: string;
}
