// Spec section 14. Prices are placeholders in paisa, to be checked with a local garage.
export const PARTS = [
  { name: 'Patch', unit: 'piece', price: 5000, reorderLevel: 10, stock: 40 },
  { name: 'Engine oil', unit: 'litre', price: 85000, reorderLevel: 10, stock: 36 },
  { name: 'Brake pad set', unit: 'set', price: 65000, reorderLevel: 3, stock: 8 },
  { name: 'Air filter', unit: 'piece', price: 45000, reorderLevel: 3, stock: 7 },
  { name: 'Oil filter', unit: 'piece', price: 55000, reorderLevel: 3, stock: 6 },
  { name: 'Battery', unit: 'piece', price: 750000, reorderLevel: 2, stock: 3 },
  { name: 'Clutch plate', unit: 'piece', price: 450000, reorderLevel: 1, stock: 1 },
];

const service = (name, vehicleType, estimateMinutes, skill, labourPrice, parts) => ({
  name,
  vehicleType,
  estimateMinutes,
  requiredSkills: [skill],
  labourPrice,
  parts,
});

export const SERVICES = [
  service('Puncture repair', 'BIKE', 15, 'general', 10000, { Patch: 1 }),
  service('Oil change', 'BIKE', 15, 'general', 20000, { 'Engine oil': 1 }),
  service('Brake pads', 'BIKE', 45, 'general', 40000, { 'Brake pad set': 1 }),
  service('Full servicing', 'BIKE', 120, 'general', 120000, { 'Engine oil': 1, 'Air filter': 1 }),
  service('Oil change', 'CAR', 40, 'general', 60000, { 'Engine oil': 4, 'Oil filter': 1 }),
  service('Battery replacement', 'CAR', 20, 'electrical', 30000, { Battery: 1 }),
  service('Clutch repair', 'CAR', 180, 'engine', 350000, { 'Clutch plate': 1 }),
];
