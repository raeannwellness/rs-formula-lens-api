export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const { q } = req.query;
    if (!q) return res.status(400).json({ error: 'Missing search query' });

    const url = `https://world.openbeautyfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=10&fields=product_name,brands,ingredients_text,_id`;

    const response = await fetch(url);
    const data = await response.json();

    // Filter to only products that have usable ingredient data
    const products = (data.products || [])
      .filter(p => p.ingredients_text && p.ingredients_text.trim().length > 20)
      .slice(0, 6)
      .map(p => ({
        id: p._id,
        name: p.product_name || '',
        brand: p.brands || '',
        ingredients: p.ingredients_text
      }));

    return res.status(200).json({ products });
  } catch (error) {
    return res.status(500).json({ error: 'Search unavailable' });
  }
}
