import type { ChecklistItemDef, PermitType, TriState } from '../types/permit';

export interface PermitTypeMeta {
  id: PermitType;
  title: string;
  shortTitle: string;
  formHeading: string;
  docId: string;
  revision: string;
  effectiveDate: string;
  numberPrefix: string;
  badgeColor: string;
  surfaceTint: string;
  borderColor: string;
  textColor: string;
  warningNote: string;
  summary: string;
  mandatoryInstructions: string[];
}

export const PERMIT_TYPE_META: Record<PermitType, PermitTypeMeta> = {
  general: {
    id: 'general',
    title: 'General / Cold Work Permit',
    shortTitle: 'General Work',
    formHeading: 'GENERAL / COLD WORK PERMIT FORMAT',
    docId: 'BRIT/LKO/EHS/LEVEL 4 F-43',
    revision: '00',
    effectiveDate: '01-04-2023',
    numberPrefix: 'BRIT/LKO/CW',
    badgeColor: '#0052CC',
    surfaceTint: '#EFF6FF',
    borderColor: '#BFDBFE',
    textColor: '#1E40AF',
    warningNote: 'Emergency trigger will make the permit null and void.',
    summary: 'Routine maintenance, line breaking, excavation, and material movement without flame or height.',
    mandatoryInstructions: [
      'This permit once completely closed must be retained for a 6-month retention period.',
      'Permit should be renewed and closed within the same day only. Specific PTW is required for confined space or height work.',
      'Entry should be made in the PTW register. If LOTO is applicable, LOTO details must be updated in this permit.',
      'This PTW is only valid for the day/date mentioned. For another date, a fresh permit must be obtained.',
      'Any deviation from the controls mentioned attracts consequence management / disciplinary action.',
      'Supervisor must be present at all times when general work is carried out. Display permit at place of work.',
    ],
  },
  height: {
    id: 'height',
    title: 'Work at Height Permit',
    shortTitle: 'Height Work',
    formHeading: 'WORK AT HEIGHT PERMIT FORMAT',
    docId: 'BRIT/LKO/EHS/LEVEL 4 F-43',
    revision: '00',
    effectiveDate: '01-04-2023',
    numberPrefix: 'BRIT/LKO/WH',
    badgeColor: '#B45309',
    surfaceTint: '#FFFBEB',
    borderColor: '#FDE68A',
    textColor: '#92400E',
    warningNote: 'Mandatory for any work planned at an elevation of 1.8 meters or more. No lone working allowed.',
    summary: 'Elevated tasks using ladders, certified scaffolding, fragile roofs, or lifting equipment above 1.8m.',
    mandatoryInstructions: [
      'Only trained personnel can issue and receive this permit. Retain closed permit for 6 months.',
      'Mandatory for any job planned at an elevation of 1.8 meters or more.',
      'Risk assessment and Method Statement must be prepared before starting any work at height.',
      'No person allowed to work below the surface area where height work is active; barricading is mandatory.',
      'Tools must be kept in a box/kit and tied to the body. Keep clear of overhead lifting machinery and electrical lines.',
      'Use only tested and certified lifting machinery and crawling boards on fragile roofs.',
      'Maintain sufficient illumination level for night work as per factory rules.',
      'If work is not completed within the same day, suspend and issue a fresh permit.',
    ],
  },
  hot: {
    id: 'hot',
    title: 'Hot Work Permit',
    shortTitle: 'Hot Work',
    formHeading: 'HOT WORK PERMIT',
    docId: 'BRIT/LKO/EHS/LEVEL 4 F-43',
    revision: '00',
    effectiveDate: '01-04-2023',
    numberPrefix: 'BRIT/LKO/HW',
    badgeColor: '#DC2626',
    surfaceTint: '#FEF2F2',
    borderColor: '#FECACA',
    textColor: '#991B1B',
    warningNote: 'If job can be done without a flame, do not proceed. Dedicated fire watcher required on-site.',
    summary: 'Welding, gas cutting, drilling, grinding, or any open-flame and spark-generating activity.',
    mandatoryInstructions: [
      'Permit can only be issued if items exposed to heat are free of flammables and surrounding area is protected.',
      'Retain closed permit for 6 months. Renew and close within the same day only.',
      'Ensure welding/cutting equipment is properly earthed and fire extinguisher (CO2/DCP) is immediately on hand.',
      'Water hose connected and ready whenever flame or spark-generating work is performed.',
      'Dedicated fire watcher must monitor spark fall zone continuously during and after work.',
      'Permit must be displayed and made available at the place of work at all times.',
    ],
  },
  confined: {
    id: 'confined',
    title: 'Confined Space Entry Permit',
    shortTitle: 'Confined Space',
    formHeading: 'CONFINED SPACE ENTRY PERMIT (LEVEL III)',
    docId: 'BRIT/EHS/LEVEL III/OCP-33',
    revision: '01',
    effectiveDate: '01.10.2018',
    numberPrefix: 'BRIT/EHS/CS',
    badgeColor: '#7C2D12',
    surfaceTint: '#FFF7ED',
    borderColor: '#FED7AA',
    textColor: '#9A3412',
    warningNote: 'Permit must not be received by contract employees. Evacuate immediately if emergency alarm sounds.',
    summary: 'Vessel, tank, silo, pit, or trench > 1.2m entry with mandatory gas test, hole watcher, and rescue plan.',
    mandatoryInstructions: [
      'Permit must NOT be received by contract employees. Emergency alarm requires immediate evacuation.',
      'Oxygen must be 20.5% minimum and ≤ 23.0%. Combustibles % LEL and toxic concentration (< TLV) verified.',
      'Confined space rescue plan must be prepared and briefed to all team members including manhole watch.',
      'Work location must be listed in the site confined space register (black letters with yellow background).',
      'Separate checklist required for welding, gas cutting, or grinding inside confined space.',
      'Hole watcher must maintain the Entry / Exit Register continuously throughout the activity.',
      'Use only low-voltage (24V hand lamp) portable lighting inside confined spaces.',
      'Supervisor must be present at all times. Follow authorization matrix for issue, renewal, and closure.',
    ],
  },
};

export const COMMON_AREAS = [
  'Line 1',
  'Line 2',
  'Line 3',
  'Line 4',
  'Mixing',
  'Premixing',
  'Oven',
  'Utility - Compressor',
  'Utility - RO',
  'Utility - DG',
  'Palm Oil',
  'Silo',
  'Boiler Area',
  'ETP / Water Treatment Plant',
  'Electrical Substation / MCC',
  'Raw Material Warehouse',
  'Rooftop / HVAC Deck',
];

export const GAS_CYLINDER_TYPES = [
  'Oxygen (O2)',
  'Acetylene (C2H2)',
  'LPG',
  'Argon',
  'CO2',
  'Nitrogen (N2)',
];

export const COMMON_ISSUERS = [
  'Karan Chaube (EHS Lead)',
  'Rajesh Sharma (Shift Engineer)',
  'Anil Verma (Maintenance Manager)',
  'Suresh Nair (Utility Head)',
  'Vikram Singh (Production Officer)',
];

export const FLAME_TYPES = [
  'Welding',
  'Gas Cutting',
  'Drilling',
  'Open Flame',
  'Grinding / Spark Generating',
  'Other Flame Source',
];

export const PPE_BY_TYPE: Record<PermitType, ChecklistItemDef[]> = {
  general: [
    { id: 'helmet', label: 'Safety helmet', group: 'Mandatory PPE', mandatory: true },
    { id: 'shoes', label: 'Safety shoes / footwear', group: 'Mandatory PPE', mandatory: true },
    { id: 'goggles', label: 'Safety goggles', group: 'Mandatory PPE', mandatory: true },
    { id: 'reflective_jacket', label: 'Reflective jacket', group: 'Mandatory PPE', mandatory: true },
    { id: 'hand_gloves', label: 'Hand gloves', group: 'Mandatory PPE', mandatory: true },
    { id: 'face_shield', label: 'Face shield', group: 'Risk-Based Additional' },
    { id: 'pvc_gloves', label: 'PVC gloves', group: 'Risk-Based Additional' },
    { id: 'material_gloves', label: 'Material handling gloves', group: 'Risk-Based Additional' },
    { id: 'ear_muff', label: 'Ear muff / plug', group: 'Risk-Based Additional' },
    { id: 'dust_mask', label: 'Dust mask', group: 'Risk-Based Additional' },
    { id: 'respirator', label: 'Respirator', group: 'Risk-Based Additional' },
    { id: 'safety_harness', label: 'Safety harness', group: 'Risk-Based Additional' },
    { id: 'gum_boots', label: 'Rubber gum boots', group: 'Risk-Based Additional' },
  ],
  height: [
    { id: 'full_body_harness', label: 'Full-body safety harness', group: 'Mandatory Height PPE', mandatory: true },
    { id: 'helmet_chin_strap', label: 'Safety helmet with chin strap', group: 'Mandatory Height PPE', mandatory: true },
    { id: 'shoes', label: 'Safety shoes', group: 'Mandatory Height PPE', mandatory: true },
    { id: 'fall_arrestor', label: 'Fall arrestor', group: 'Mandatory Height PPE', mandatory: true },
    { id: 'lifeline', label: 'Lifeline anchored & inspected', group: 'Mandatory Height PPE', mandatory: true },
    { id: 'goggles_shield', label: 'Goggles / Face shield', group: 'Head & Hand Protection' },
    { id: 'heat_gloves', label: 'Heat resistant gloves', group: 'Head & Hand Protection' },
    { id: 'heat_sleeves', label: 'Heat resistant sleeves', group: 'Head & Hand Protection' },
  ],
  hot: [
    { id: 'welding_shield', label: 'Welding shield / goggles', group: 'Mandatory Hot Work PPE', mandatory: true },
    { id: 'heat_gloves', label: 'Heat-resistant gloves', group: 'Mandatory Hot Work PPE', mandatory: true },
    { id: 'leather_apron', label: 'Leather apron', group: 'Mandatory Hot Work PPE', mandatory: true },
    { id: 'fire_extinguisher', label: 'Fire extinguisher on-site (CO2 / DCP)', group: 'Mandatory Hot Work PPE', mandatory: true },
    { id: 'shoes', label: 'Safety shoes / rubber boots', group: 'Mandatory Hot Work PPE', mandatory: true },
    { id: 'helmet', label: 'Safety helmet', group: 'Mandatory Hot Work PPE', mandatory: true },
    { id: 'face_shield', label: 'Face shield', group: 'Additional Protection' },
    { id: 'heat_sleeves', label: 'Heat-resistant sleeves', group: 'Additional Protection' },
    { id: 'ear_plug', label: 'Ear plug / ear muff', group: 'Additional Protection' },
    { id: 'dust_mask', label: 'Dust mask', group: 'Additional Protection' },
    { id: 'respirator', label: 'Respirator', group: 'Additional Protection' },
  ],
  confined: [
    { id: 'gas_detector', label: 'Gas detector (O2 / LEL check verified)', group: 'Mandatory Confined Space PPE', mandatory: true },
    { id: 'scba_respirator', label: 'SCBA / breathing apparatus', group: 'Mandatory Confined Space PPE', mandatory: true },
    { id: 'harness_retrieval', label: 'Safety harness with retrieval lifeline', group: 'Mandatory Confined Space PPE', mandatory: true },
    { id: 'standby_person', label: 'Standby person / hole watcher assigned', group: 'Mandatory Confined Space PPE', mandatory: true },
    { id: 'blower_ventilation', label: 'Forced ventilation / blower running', group: 'Mandatory Confined Space PPE', mandatory: true },
    { id: 'helmet', label: 'Hard hat / safety helmet', group: 'Mandatory Confined Space PPE', mandatory: true },
    { id: 'safety_glasses', label: 'Safety glasses & footwear', group: 'Additional Protection' },
    { id: 'lifting_device', label: 'Lifting / retrieval tripod device', group: 'Additional Protection' },
    { id: 'natural_ventilation', label: 'Natural ventilation open', group: 'Additional Protection' },
    { id: 'scaffolding', label: 'Scaffolding inside vessel', group: 'Additional Protection' },
    { id: 'hooker', label: 'Hooker / airline respirator', group: 'Breathing Options' },
    { id: 'canister', label: 'Canister / cartridge mask', group: 'Breathing Options' },
    { id: 'dust_mask', label: 'Dust mask', group: 'Breathing Options' },
  ],
};

export const ENERGY_ISOLATION_ITEMS: ChecklistItemDef[] = [
  { id: 'iso_electrical', label: 'Equipment electrically isolated (Locked out & tagged out)', group: 'Energy Isolation' },
  { id: 'iso_process', label: 'Equipment process isolated (valves shut & locked, zero energy state)', group: 'Energy Isolation' },
  { id: 'iso_red_tags', label: 'Red danger tags used', group: 'Energy Isolation' },
  { id: 'iso_area_clean', label: 'Area cleaned of oil, chemicals, and combustibles', group: 'Energy Isolation' },
  { id: 'iso_adjoining_hazard', label: 'Are adjoining equipment / operations hazardous to this job?', group: 'Energy Isolation' },
  { id: 'iso_spark_tools', label: 'Can spark-producing tools be used (e.g., hammer)?', group: 'Energy Isolation' },
];

export const SPECIFIC_CHECKS_BY_TYPE: Record<PermitType, ChecklistItemDef[]> = {
  general: [
    // Line Breaking
    { id: 'lb_purge', label: 'Ensure purging / draining is done', group: 'Line Breaking' },
    { id: 'lb_shower', label: 'Verify operability of closest safety shower and eye wash station', group: 'Line Breaking' },
    { id: 'lb_isolated', label: 'Pipeline isolated for gas / acid / pneumatic; water valve locked & tagged', group: 'Line Breaking' },
    { id: 'lb_valves', label: 'Ensure control valves are closed', group: 'Line Breaking' },
    { id: 'lb_drainage', label: 'Ensure proper drainage provided for disposal of contents', group: 'Line Breaking' },
    { id: 'lb_depressurized', label: 'Ensure the line is depressurized', group: 'Line Breaking' },
    { id: 'lb_barricade', label: 'Ensure proper barricading is provided around work area', group: 'Line Breaking' },
    // Excavation
    { id: 'ex_oxygen', label: 'For deep/tunnel excavation, oxygen check is done', group: 'Excavation' },
    { id: 'ex_access', label: 'Ensure proper access / egress provided', group: 'Excavation' },
    { id: 'ex_utilities', label: 'Underground utilities & overhead lines located, marked & protected', group: 'Excavation' },
    { id: 'ex_barricade', label: 'Ensure proper barricading around the area', group: 'Excavation' },
    { id: 'ex_trench_12m', label: 'Trench deeper than 1.2m treated as confined space', group: 'Excavation' },
    { id: 'ex_soil', label: 'Soil quality tested and records maintained', group: 'Excavation' },
    { id: 'ex_shoring', label: 'Provisions for shielding, shoring, and sloping in place', group: 'Excavation' },
    // Material Movement
    { id: 'mm_stack', label: 'Stack height fixed at 1.2 meters', group: 'Material Movement' },
    { id: 'mm_path', label: 'Path of movement is free of obstacles', group: 'Material Movement' },
    { id: 'mm_weight', label: 'Weight limits respected (Food/Chem < 1T, Packaging/Cartons < 2T)', group: 'Material Movement' },
    { id: 'mm_aids', label: 'Forklifts or mechanical aids used for transport', group: 'Material Movement' },
    { id: 'mm_speed', label: 'Material movement takes place at walking speed', group: 'Material Movement' },
    { id: 'mm_floor', label: 'Floor is not slippery', group: 'Material Movement' },
    { id: 'mm_lighting', label: 'Adequate lighting is provided', group: 'Material Movement' },
    { id: 'mm_crane_load', label: 'No overloading during cranes / hydra / cherry picker use', group: 'Material Movement' },
  ],
  height: [
    // Section C: Hazards Associated
    { id: 'hz_falling_objects', label: 'Falling objects', group: 'Section C: Hazards Associated' },
    { id: 'hz_falling_persons', label: 'Falling persons', group: 'Section C: Hazards Associated' },
    { id: 'hz_manual_load', label: 'Manual handling of loads', group: 'Section C: Hazards Associated' },
    { id: 'hz_overhead_lines', label: 'Overhead electrical lines', group: 'Section C: Hazards Associated' },
    { id: 'hz_unguarded_edges', label: 'Unguarded edges', group: 'Section C: Hazards Associated' },
    { id: 'hz_unsecured_ladders', label: 'Unsecured ladders', group: 'Section C: Hazards Associated' },
    { id: 'hz_lack_space', label: 'Lack of space', group: 'Section C: Hazards Associated' },
    { id: 'hz_uneven_floor', label: 'Uneven floor surfaces', group: 'Section C: Hazards Associated' },
    { id: 'hz_fragile_roof', label: 'Fragile roof', group: 'Section C: Hazards Associated' },
    // Section D-1: Ladder Checks
    { id: 'ld_good_cond', label: 'Ladder in good condition?', group: 'Section D-1: Ladder Checks' },
    { id: 'ld_footing', label: 'Base is mounted with good footing?', group: 'Section D-1: Ladder Checks' },
    { id: 'ld_barrier', label: 'Barrier at base of ladder & warning signs displayed?', group: 'Section D-1: Ladder Checks' },
    { id: 'ld_secured', label: 'Secured and long enough?', group: 'Section D-1: Ladder Checks' },
    { id: 'ld_overlap', label: 'If extended, at least 2 rungs overlap?', group: 'Section D-1: Ladder Checks' },
    { id: 'ld_not_platform', label: 'Ladder is NOT being used as working platform?', group: 'Section D-1: Ladder Checks' },
    // Section D-2: Scaffolding Checks
    { id: 'sc_certified', label: 'Scaffold is certified and tagged?', group: 'Section D-2: Scaffolding Checks' },
    { id: 'sc_handrails', label: 'Hand rails and kick boards are in place?', group: 'Section D-2: Scaffolding Checks' },
    { id: 'sc_barriers', label: 'Barrier and warning signs are in place?', group: 'Section D-2: Scaffolding Checks' },
    { id: 'sc_electrical', label: 'All electrical fittings are safely routed?', group: 'Section D-2: Scaffolding Checks' },
  ],
  hot: [
    // Section B: Prior to Use of Flame
    { id: 'hw_flammable_inside', label: 'Do items exposed to heat contain flammable material?', group: 'Section B: Pre-Flame Checks' },
    { id: 'hw_line_blinded', label: 'Line isolated and blind (slip plate applied) / flushed / decontaminated', group: 'Section B: Pre-Flame Checks' },
    { id: 'hw_clean_combustibles', label: 'Area clean of combustible materials (open drains, exhaust vents)', group: 'Section B: Pre-Flame Checks' },
    // Additional Precautions While Flame Used
    { id: 'hw_water_hose', label: 'A) Water hose connected and ready', group: 'Precautions While Flame Active' },
    { id: 'hw_extinguisher', label: 'B) CO2 or DCP extinguisher on hand', group: 'Precautions While Flame Active' },
    { id: 'hw_drains_prot', label: 'C) Drains protected', group: 'Precautions While Flame Active' },
    { id: 'hw_cables_prot', label: 'D) Electrical / instrument cabling & adjacent equipment protected', group: 'Precautions While Flame Active' },
    { id: 'hw_struct_prot', label: 'E) Surrounding structure, piping & drains protected', group: 'Precautions While Flame Active' },
    { id: 'hw_iso_req', label: 'F) Is energy isolation required? (Complete Isolation section)', group: 'Precautions While Flame Active' },
  ],
  confined: [
    { id: 'cs_elec_iso', label: '1. Equipment electrically isolated (Normal / Backup / Fuses pulled)', group: 'Equipment Preparation (Items 1–9)' },
    { id: 'cs_mech_iso', label: '2. Equipment mechanically isolated (Belts removed / Coupling locked)', group: 'Equipment Preparation (Items 1–9)' },
    { id: 'cs_immobilized', label: '3. Equipment immobilized (Rotating parts / roll / falling object)', group: 'Equipment Preparation (Items 1–9)' },
    { id: 'cs_process_iso', label: '4. Process isolated (Line blind / Double block & bleed / Orifice)', group: 'Equipment Preparation (Items 1–9)' },
    { id: 'cs_washed_purged', label: '5. Equipment washed / steamed / purged and free of toxic gases', group: 'Equipment Preparation (Items 1–9)' },
    { id: 'cs_residuals', label: '6. All residual materials removed', group: 'Equipment Preparation (Items 1–9)' },
    { id: 'cs_low_voltage', label: '7. Portable lighting is low voltage (24V hand lamp) type', group: 'Equipment Preparation (Items 1–9)' },
    { id: 'cs_manhole_watch', label: '8. Mandatory manhole watch assigned & briefed', group: 'Equipment Preparation (Items 1–9)' },
    { id: 'cs_surroundings', label: '9. Surrounding conditions (weather, wind) permit safe entry', group: 'Equipment Preparation (Items 1–9)' },
  ],
};

export function createDefaultPpeChecks(type: PermitType): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const item of PPE_BY_TYPE[type]) {
    map[item.id] = false;
  }
  return map;
}

export function createDefaultSpecificChecks(type: PermitType): Record<string, TriState> {
  const map: Record<string, TriState> = {};
  for (const item of SPECIFIC_CHECKS_BY_TYPE[type]) {
    map[item.id] = type === 'general' ? 'na' : 'no';
  }
  return map;
}

export function createDefaultIsolationChecks(): Record<string, TriState> {
  const map: Record<string, TriState> = {};
  for (const item of ENERGY_ISOLATION_ITEMS) {
    map[item.id] = 'na';
  }
  return map;
}
