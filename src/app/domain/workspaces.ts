export type Resource =
  | 'front-desk'
  | 'triage'
  | 'platform'
  | 'subscriptions'
  | 'platform-operations'
  | 'integrations'
  | 'record-requests'
  | 'clinical-governance'
  | 'quality'
  | 'network'
  | 'overview'
  | 'appointments'
  | 'scheduling'
  | 'patients'
  | 'queue'
  | 'clinical'
  | 'my-patients'
  | 'my-schedule'
  | 'inbox'
  | 'me'
  | 'inpatient-physician'
  | 'nursing-station'
  | 'emergency'
  | 'critical-care'
  | 'operation-theatre'
  | 'beds'
  | 'billing'
  | 'finance'
  | 'insurance'
  | 'inventory'
  | 'procurement'
  | 'workforce'
  | 'biomedical'
  | 'hospital-support'
  | 'patient-transport'
  | 'crm'
  | 'marketing'
  | 'analytics'
  | 'automation'
  | 'laboratory'
  | 'radiology'
  | 'blood-bank'
  | 'pharmacy'
  | 'portal';

interface Workspace {
  id: string;
  title: string;
  group: string;
  icon: string;
  resource?: Resource;
  inpatient?: boolean;
}

export const workspaces: readonly Workspace[] = [
  {
    id: 'D01',
    title: 'SaaS Super Admin',
    group: 'Platform',
    icon: 'building',
    resource: 'platform',
  },
  {
    id: 'D02',
    title: 'Customer Success & Subscriptions',
    group: 'Platform',
    icon: 'wallet',
    resource: 'subscriptions',
  },
  {
    id: 'D03',
    title: 'Platform Operations',
    group: 'Platform',
    icon: 'activity',
    resource: 'platform-operations',
  },
  {
    id: 'D04',
    title: 'Interoperability & Integration',
    group: 'Platform',
    icon: 'network',
    resource: 'integrations',
  },
  {
    id: 'D05',
    title: 'Healthcare Network Executive',
    group: 'Governance',
    icon: 'activity',
    resource: 'network',
  },
  {
    id: 'D06',
    title: 'Hospital Overview',
    group: 'Governance',
    icon: 'layout',
    resource: 'overview',
  },
  {
    id: 'D07',
    title: 'Medical Director',
    group: 'Governance',
    icon: 'stethoscope',
    resource: 'clinical-governance',
  },
  {
    id: 'D08',
    title: 'Quality & Compliance',
    group: 'Governance',
    icon: 'shield',
    resource: 'quality',
  },
  {
    id: 'D09',
    title: 'Front Desk & Reception',
    group: 'Patient access',
    icon: 'users',
    resource: 'patients',
  },
  {
    id: 'D10',
    title: 'Appointments & Scheduling',
    group: 'Patient access',
    icon: 'calendar',
    resource: 'appointments',
  },
  {
    id: 'D11',
    title: 'Smart Queue Command Center',
    group: 'Patient access',
    icon: 'list',
    resource: 'queue',
  },
  {
    id: 'D12',
    title: 'Patient & Family',
    group: 'Patient access',
    icon: 'heart',
    resource: 'portal',
  },
  {
    id: 'D13',
    title: 'Doctor / OPD Workspace',
    group: 'Clinical',
    icon: 'stethoscope',
    resource: 'clinical',
  },
  {
    id: 'D14',
    title: 'IPD Physician Workspace',
    group: 'Clinical',
    icon: 'clipboard',
    inpatient: true,
    resource: 'inpatient-physician',
  },
  {
    id: 'D15',
    title: 'Nursing Station',
    group: 'Clinical',
    icon: 'heart',
    inpatient: true,
    resource: 'nursing-station',
  },
  {
    id: 'D16',
    title: 'Emergency / Casualty',
    group: 'Clinical',
    icon: 'activity',
    inpatient: true,
    resource: 'emergency',
  },
  {
    id: 'D17',
    title: 'ICU & Critical Care',
    group: 'Clinical',
    icon: 'activity',
    inpatient: true,
    resource: 'critical-care',
  },
  {
    id: 'D18',
    title: 'Operation Theatre',
    group: 'Clinical',
    icon: 'calendar',
    inpatient: true,
    resource: 'operation-theatre',
  },
  {
    id: 'D19',
    title: 'Admission, Bed & Discharge',
    group: 'Clinical',
    icon: 'bed',
    resource: 'beds',
    inpatient: true,
  },
  {
    id: 'D20',
    title: 'Laboratory / LIMS',
    group: 'Diagnostics',
    icon: 'flask',
    resource: 'laboratory',
  },
  {
    id: 'D21',
    title: 'Radiology & Imaging',
    group: 'Diagnostics',
    icon: 'scan',
    resource: 'radiology',
  },
  { id: 'D22', title: 'Pharmacy', group: 'Diagnostics', icon: 'cross', resource: 'pharmacy' },
  {
    id: 'D23',
    title: 'Blood Bank',
    group: 'Diagnostics',
    icon: 'heart',
    resource: 'blood-bank',
    inpatient: true,
  },
  {
    id: 'D24',
    title: 'Patient Billing & Cashier',
    group: 'Finance',
    icon: 'wallet',
    resource: 'billing',
  },
  { id: 'D25', title: 'Finance & Revenue', group: 'Finance', icon: 'wallet', resource: 'finance' },
  { id: 'D26', title: 'Insurance & TPA', group: 'Finance', icon: 'shield', resource: 'insurance' },
  {
    id: 'D27',
    title: 'Inventory & Stores',
    group: 'Operations',
    icon: 'list',
    resource: 'inventory',
  },
  {
    id: 'D28',
    title: 'Procurement',
    group: 'Operations',
    icon: 'clipboard',
    resource: 'procurement',
  },
  { id: 'D29', title: 'HR & Workforce', group: 'Operations', icon: 'users', resource: 'workforce' },
  {
    id: 'D30',
    title: 'Asset & Biomedical Engineering',
    group: 'Operations',
    icon: 'settings',
    resource: 'biomedical',
  },
  {
    id: 'D31',
    title: 'Hospital Support Services',
    group: 'Operations',
    icon: 'layers',
    resource: 'hospital-support',
    inpatient: true,
  },
  {
    id: 'D32',
    title: 'Ambulance & Patient Transport',
    group: 'Operations',
    icon: 'ambulance',
    resource: 'patient-transport',
    inpatient: true,
  },
  {
    id: 'D33',
    title: 'Healthcare CRM & Contact Center',
    group: 'Engagement',
    icon: 'users',
    resource: 'crm',
  },
  {
    id: 'D34',
    title: 'Marketing & Engagement',
    group: 'Engagement',
    icon: 'heart',
    resource: 'marketing',
  },
  {
    id: 'D35',
    title: 'Enterprise Analytics & BI',
    group: 'Intelligence',
    icon: 'chart',
    resource: 'analytics',
  },
  {
    id: 'D36',
    title: 'AI & Automation Control Center',
    group: 'Intelligence',
    icon: 'settings',
    resource: 'automation',
  },
];

export const inpatientWorkspaces = new Set(
  workspaces.filter((workspace) => workspace.inpatient).map((workspace) => workspace.id),
);

export function workspaceEnabled(
  facility: { inpatient: boolean; engagement?: boolean } | undefined,
  workspace: string,
) {
  if (inpatientWorkspaces.has(workspace)) return !!facility?.inpatient;
  if (workspace === 'D33' || workspace === 'D34') return facility?.engagement !== false;
  return true;
}

export const navigation = [
  { title: 'Organizations', resource: 'platform', icon: 'building', workspace: 'D01' },
  { title: 'Subscriptions', resource: 'subscriptions', icon: 'wallet', workspace: 'D02' },
  {
    title: 'Platform operations',
    resource: 'platform-operations',
    icon: 'activity',
    workspace: 'D03',
  },
  { title: 'Integrations', resource: 'integrations', icon: 'network', workspace: 'D04' },
  { title: 'Record requests', resource: 'record-requests', icon: 'clipboard', workspace: 'D04' },
  { title: 'Network performance', resource: 'network', icon: 'activity', workspace: 'D05' },
  { title: 'Overview', resource: 'overview', icon: 'layout', workspace: 'D06' },
  {
    title: 'Clinical governance',
    resource: 'clinical-governance',
    icon: 'stethoscope',
    workspace: 'D07',
  },
  { title: 'Quality & compliance', resource: 'quality', icon: 'shield', workspace: 'D08' },
  { title: 'Front desk', resource: 'front-desk', icon: 'layout', workspace: 'D10' },
  { title: 'Appointments', resource: 'appointments', icon: 'calendar', workspace: 'D10' },
  { title: 'Scheduling', resource: 'scheduling', icon: 'clock', workspace: 'D10' },
  { title: 'Patients', resource: 'patients', icon: 'users', workspace: 'D09' },
  { title: 'Triage', resource: 'triage', icon: 'heart', workspace: 'D11' },
  { title: 'Consultation queue', resource: 'queue', icon: 'list', workspace: 'D11' },
  { title: 'Today', resource: 'clinical', icon: 'stethoscope', workspace: 'D13' },
  { title: 'My patients', resource: 'my-patients', icon: 'users', workspace: 'D13' },
  { title: 'Schedule', resource: 'my-schedule', icon: 'calendar', workspace: 'D13' },
  { title: 'Inbox', resource: 'inbox', icon: 'bell', workspace: 'D13' },
  { title: 'Me', resource: 'me', icon: 'user', workspace: 'D13' },
  {
    title: 'Inpatient physician',
    resource: 'inpatient-physician',
    icon: 'clipboard',
    workspace: 'D14',
  },
  { title: 'Nursing station', resource: 'nursing-station', icon: 'heart', workspace: 'D15' },
  { title: 'Emergency', resource: 'emergency', icon: 'activity', workspace: 'D16' },
  { title: 'ICU & critical care', resource: 'critical-care', icon: 'activity', workspace: 'D17' },
  { title: 'Operation theatre', resource: 'operation-theatre', icon: 'calendar', workspace: 'D18' },
  { title: 'Bed management', resource: 'beds', icon: 'bed', workspace: 'D19' },
  { title: 'Laboratory', resource: 'laboratory', icon: 'flask', workspace: 'D20' },
  { title: 'Radiology & imaging', resource: 'radiology', icon: 'scan', workspace: 'D21' },
  { title: 'Pharmacy', resource: 'pharmacy', icon: 'cross', workspace: 'D22' },
  { title: 'Blood bank', resource: 'blood-bank', icon: 'heart', workspace: 'D23' },
  { title: 'Revenue cycle', resource: 'billing', icon: 'wallet', workspace: 'D24' },
  { title: 'Finance & revenue', resource: 'finance', icon: 'wallet', workspace: 'D25' },
  { title: 'Insurance & TPA', resource: 'insurance', icon: 'shield', workspace: 'D26' },
  { title: 'Inventory & stores', resource: 'inventory', icon: 'list', workspace: 'D27' },
  { title: 'Procurement', resource: 'procurement', icon: 'clipboard', workspace: 'D28' },
  { title: 'HR & workforce', resource: 'workforce', icon: 'users', workspace: 'D29' },
  { title: 'Biomedical engineering', resource: 'biomedical', icon: 'settings', workspace: 'D30' },
  {
    title: 'Hospital support services',
    resource: 'hospital-support',
    icon: 'layers',
    workspace: 'D31',
  },
  {
    title: 'Ambulance & patient transport',
    resource: 'patient-transport',
    icon: 'ambulance',
    workspace: 'D32',
  },
  { title: 'My care', resource: 'portal', icon: 'heart', workspace: 'D12' },
  { title: 'CRM & contact center', resource: 'crm', icon: 'users', workspace: 'D33' },
  { title: 'Marketing & engagement', resource: 'marketing', icon: 'heart', workspace: 'D34' },
  { title: 'Enterprise analytics', resource: 'analytics', icon: 'chart', workspace: 'D35' },
  { title: 'AI & automation', resource: 'automation', icon: 'settings', workspace: 'D36' },
] as const;

/** Screens that need a clinician profile, not just access to the outpatient workspace. */
export const clinicianResources: readonly string[] = ['my-patients', 'my-schedule', 'inbox', 'me'];

export const platformResources: readonly string[] = [
  'platform',
  'subscriptions',
  'platform-operations',
  'integrations',
  'record-requests',
];
