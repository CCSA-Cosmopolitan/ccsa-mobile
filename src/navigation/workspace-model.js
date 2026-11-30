// Presentation routing only. Server permissions and legacy module guards remain authoritative.
export const MODULES = [
  { id: 'farmers', title: 'Farmers & farms', description: 'Register farmers and capture their farms.', icon: 'leaf-outline', route: 'MainTabs', record: 'FarmersList', capture: 'AddFarmer', roles: ['agent', 'admin', 'manager'] },
  { id: 'households', title: 'Households', description: 'Capture dwellings, residents and energy use.', icon: 'home-outline', route: 'HouseholdApp', record: 'HouseholdList', capture: 'HouseholdCapture', roles: ['household_agent', 'admin', 'manager'] },
  { id: 'surveys', title: 'Field surveys', description: 'Complete assigned questionnaires.', icon: 'clipboard-outline', route: 'SurveyApp', record: 'SurveyList', roles: ['survey_agent', 'admin', 'manager'] },
  { id: 'corrections', title: 'Data correction', description: 'Find records and submit corrections.', icon: 'create-outline', route: 'CorrectionApp', record: 'CorrectionSearch', roles: ['data_correction_agent', 'admin', 'manager'] },
  { id: 'businesses', title: 'Agri-businesses', description: 'Register commercial stakeholders.', icon: 'business-outline', route: 'AgriBusinessApp', record: 'AgriBusinessList', capture: 'AgriBusinessLeadForm', roles: ['agri_business_agent', 'admin', 'manager'] },
];
export const ROLE_LABELS = { agent: 'Farmer enrollment agent', household_agent: 'Household enrollment agent', survey_agent: 'Survey agent', data_correction_agent: 'Data correction agent', agri_business_agent: 'Agri-business agent', manager: 'Field operations manager', admin: 'Administrator' };
export function modulesForRole(role) { return MODULES.filter(module => module.roles.includes(role)); }
export function defaultModule(role) { return modulesForRole(role)[0] || null; }
