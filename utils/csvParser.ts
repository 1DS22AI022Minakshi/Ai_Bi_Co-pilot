import Papa from 'papaparse';

export function parseCSV(file: File): Promise<Record<string, unknown>[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
      complete: (results) => {
        resolve(results.data as Record<string, unknown>[]);
      },
      error: (error) => {
        reject(error);
      },
    });
  });
}

export function parseTSV(file: File): Promise<Record<string, unknown>[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      delimiter: '\t',
      skipEmptyLines: true,
      dynamicTyping: true,
      complete: (results) => {
        resolve(results.data as Record<string, unknown>[]);
      },
      error: (error) => {
        reject(error);
      },
    });
  });
}

export function generateSampleData(): Record<string, unknown>[] {
  const categories = ['Electronics', 'Clothing', 'Food', 'Books', 'Sports'];
  const regions = ['North', 'South', 'East', 'West', 'Central'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const data: Record<string, unknown>[] = [];
  for (let i = 0; i < 120; i++) {
    const month = months[i % 12];
    const year = i < 60 ? 2023 : 2024;
    data.push({
      date: `${year}-${String((i % 12) + 1).padStart(2, '0')}-01`,
      month: `${month} ${year}`,
      category: categories[i % categories.length],
      region: regions[Math.floor(i / 24) % regions.length],
      revenue: Math.round((Math.random() * 50000 + 10000) * 100) / 100,
      orders: Math.floor(Math.random() * 500 + 50),
      units_sold: Math.floor(Math.random() * 1000 + 100),
      avg_order_value: Math.round((Math.random() * 200 + 50) * 100) / 100,
      customer_satisfaction: Math.round((Math.random() * 2 + 3) * 10) / 10,
      profit_margin: Math.round((Math.random() * 30 + 10) * 10) / 10,
    });
  }
  return data;
}
