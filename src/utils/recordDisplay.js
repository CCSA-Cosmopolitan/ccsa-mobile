export function recordedDate(value) {
  if (!value) return 'Date not recorded';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date not recorded' : date.toLocaleDateString();
}

export function localPerformance(farmers, households, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const records = [...farmers.map(record => ({ date: record.createdAt || record.registrationDate, type: 'farmer' })), ...households.map(record => ({ date: record.timestamp || record.createdAt, type: 'household' }))];
  const countSince = (start, type) => records.filter(record => (!type || record.type === type) && record.date && new Date(record.date).getTime() >= start && new Date(record.date).getTime() <= now.getTime()).length;
  return { totalEnrollments: records.length, totalFarmers: farmers.length, totalHouseholds: households.length, todayTotal: countSince(today), todayFarmers: countSince(today, 'farmer'), todayHouseholds: countSince(today, 'household'), thisWeekTotal: countSince(today - 7 * 86400000), thisMonthTotal: countSince(today - 30 * 86400000), recentActivity: [] };
}
