export default async function handler(req, res) {
    // Only allow POST
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Méthode non autorisée' });
    }

    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    const { email, source } = req.body || {};

    // Validate email
    if (!email || !email.includes('@') || !email.includes('.')) {
        return res.status(400).json({ error: 'Adresse email invalide.' });
    }

    const BREVO_API_KEY = process.env.BREVO_API_KEY;
    const BREVO_LIST_ID = parseInt(process.env.BREVO_LIST_ID || '3', 10);

    if (!BREVO_API_KEY) {
        console.error('BREVO_API_KEY is not set');
        return res.status(500).json({ error: 'Configuration serveur manquante.' });
    }

    try {
        const response = await fetch('https://api.brevo.com/v3/contacts', {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
                'api-key': BREVO_API_KEY,
            },
            body: JSON.stringify({
                email,
                listIds: [BREVO_LIST_ID],
                updateEnabled: true,
                attributes: {
                    SOURCE: source || 'Unknown',
                    SIGNUP_DATE: new Date().toISOString().split('T')[0],
                },
            }),
        });

        // 201 = created, 204 = no content (updated)
        if (response.ok || response.status === 201 || response.status === 204) {
            return res.status(200).json({ success: true, message: 'Inscription réussie !' });
        }

        const data = await response.json().catch(() => ({}));

        // Handle duplicate contact (Brevo returns this as an error but it's OK for us)
        if (data.code === 'duplicate_parameter') {
            return res.status(200).json({ success: true, message: 'Vous êtes déjà inscrit !' });
        }

        console.error('Brevo API error:', data);
        return res.status(response.status).json({
            error: data.message || 'Erreur lors de l\'inscription.',
        });
    } catch (err) {
        console.error('Network error:', err);
        return res.status(500).json({ error: 'Erreur de connexion au service email.' });
    }
}
