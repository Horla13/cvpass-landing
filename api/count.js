export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Méthode non autorisée' });
    }

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');

    const BREVO_API_KEY = process.env.BREVO_API_KEY;
    const BREVO_LIST_ID = process.env.BREVO_LIST_ID || '3';

    if (!BREVO_API_KEY) {
        return res.status(200).json({ count: 0 });
    }

    try {
        const response = await fetch(`https://api.brevo.com/v3/contacts/lists/${BREVO_LIST_ID}`, {
            headers: {
                'Accept': 'application/json',
                'api-key': BREVO_API_KEY,
            },
        });

        if (!response.ok) {
            return res.status(200).json({ count: 0 });
        }

        const data = await response.json();
        const count = data.totalSubscribers || data.uniqueSubscribers || 0;

        return res.status(200).json({ count });
    } catch (err) {
        console.error('Error fetching subscriber count:', err);
        return res.status(200).json({ count: 0 });
    }
}
