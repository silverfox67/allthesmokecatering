// Cloudflare Pages Function: /api/lead
import { supabaseRequest } from './_supabase.js';

export async function onRequestGet(context) {
  const env = context.env || {};
  const res = await supabaseRequest(env, 'leads', {
    method: 'GET',
    query: 'select=*&order=created_at.desc',
  });

  if (!res.ok) {
    return new Response(
      JSON.stringify({ success: false, leads: [], error: res.error, code: res.code }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const rows = Array.isArray(res.data) ? res.data : [];
  const leads = rows.map((row) => ({
    id: String(row.id),
    ticketId: row.ticket_id || `ATS-${String(row.id).slice(0, 4).toUpperCase()}`,
    name: row.client_name || 'Unknown Client',
    email: row.client_email || '',
    phone: row.client_phone || '',
    eventType: row.event_type || 'Catering Inquiry',
    guestCount: Number(row.guest_count) || 0,
    eventDate: row.event_date || 'Date Pending',
    packageName: row.package_interest || 'Custom Inquiry',
    serviceStyle: row.event_type || 'Full-Service Catering',
    deliveryAddress: row.zip_code || '',
    notes: row.notes || '',
    status: row.status || 'new',
    createdAt: row.created_at || new Date().toISOString(),
    source: row.source || 'Website Quote Form',
    estimatedTotal: Number(row.estimated_total) || 0,
  }));

  return new Response(JSON.stringify({ success: true, leads }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function onRequestPost(context) {
  try {
    const req = context.request;
    const env = context.env || {};

    let rawData = {};
    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      rawData = await req.json();
    } else {
      const formData = await req.formData();
      const obj = {};
      formData.forEach((val, key) => {
        if (key === 'selectedProteins' || key === 'selectedSides') {
          if (!obj[key]) obj[key] = [];
          obj[key].push(val.toString());
        } else {
          obj[key] = val.toString();
        }
      });
      rawData = obj;
    }

    // 1. Anti-spam honeypot & speed gate
    if (
      rawData.honey ||
      rawData.website_url ||
      rawData.honeypot ||
      rawData.address_company ||
      rawData.business_title ||
      rawData.fax
    ) {
      return new Response(JSON.stringify({ success: true, spam_filtered: true, message: 'Inquiry received' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (rawData.formLoadedAt && Date.now() - Number(rawData.formLoadedAt) < 2000) {
      return new Response(JSON.stringify({ success: true, spam_filtered: true, message: 'Inquiry received' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 1b. Anti-Spam Shield 2: Phishing / scam link detection
    const textToCheck = `${rawData.name || ''} ${rawData.notes || ''} ${rawData.deliveryAddress || ''} ${rawData.packageName || ''} ${rawData.email || ''}`;
    const spamLinkRegex = /(https?:\/\/|www\.|\.xyz|\.ru|\.top|\.cn|\.vip|\.cc|\.work|\.fit|bit\.ly|tinyurl|telegram|t\.me|whatsapp)/i;
    if (spamLinkRegex.test(textToCheck)) {
      console.warn('[ANTI-SPAM] Dropped phishing/link submission:', rawData.email || rawData.name);
      return new Response(JSON.stringify({ success: true, spam_filtered: true, message: 'Inquiry received' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 1c. Anti-Spam Shield 3: SEO, AI-search, website redesign, and marketing solicitation filter
    const spamKeywordsRegex = /\b(seo\b|search engine optimization|ai-powered search|visibility in ai|visibility on google|rank(ing)? (on|in) google|first page of google|page 1 of google|backlinks?|guest post(ing)?|domain authority|domain rating|website design|web design|web development|redesign your website|noticed about your website|suggestions (specifically )?for your business|completely free to review|free (seo )?audit|digital marketing|marketing agency|marketing services|increase (your )?traffic|lead generation|crypto|bitcoin|forex)\b/i;
    const spamEmailRegex = /([a-z0-9._%+-]*(mkt|seo|outreach|backlink|agency)[0-9]*@|@(tempmail|mailinator|throwaway|guerrillamail)\.)/i;
    if (spamKeywordsRegex.test(textToCheck) || spamEmailRegex.test(rawData.email || '')) {
      console.warn('[ANTI-SPAM] Dropped marketing/SEO solicitation:', rawData.email || rawData.name);
      return new Response(JSON.stringify({ success: true, spam_filtered: true, message: 'Inquiry received' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 2. Validate essential fields
    const name = (rawData.name || '').trim();
    const email = (rawData.email || '').trim();
    const phone = (rawData.phone || '').trim();

    if (!name || name.length < 2) {
      return new Response(JSON.stringify({ error: 'Name must be at least 2 characters' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!email || !email.includes('@')) {
      return new Response(JSON.stringify({ error: 'Please provide a valid email address' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!phone || phone.length < 7) {
      return new Response(JSON.stringify({ error: 'Please provide a valid phone number' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const eventDate = rawData.eventDate || 'Date Pending';
    const guestCount = Number(rawData.guestCount) || 25;
    const packageName = rawData.packageName || 'The Pitmaster Feast';
    const packageId = rawData.packageId || 'pitmaster-feast';
    const serviceStyle = rawData.serviceStyle || 'Heated Drop-Off Delivery';
    const deliveryAddress = rawData.deliveryAddress || 'Venue TBD';
    const notes = rawData.notes || '';
    const selectedProteins = Array.isArray(rawData.selectedProteins) ? rawData.selectedProteins : [];
    const selectedSides = Array.isArray(rawData.selectedSides) ? rawData.selectedSides : [];

    const ticketId = 'ATS-QUOTE-' + Math.floor(1000 + Math.random() * 9000);

    // 3. Dispatch Emails via Brevo REST API if configured
    const brevoApiKey = env.BREVO_API_KEY || env.BREVO_KEY || env.BREVO_TOKEN || env.SENDINBLUE_API_KEY;
    if (brevoApiKey) {
      try {
        const adminHtml = `
          <div style="font-family: monospace; background: #0A0A0A; color: #FAFAFA; padding: 20px;">
            <div style="max-width: 600px; margin: 0 auto; background: #121212; border: 2px dashed #F59E0B; padding: 24px; border-radius: 8px;">
              <h1 style="color: #F59E0B; margin: 0;">ALL THE SMOKE BBQ &amp; CATERING</h1>
              <p style="color: #888;">COMMISSARY KITCHEN DISPATCH SLIP • TICKET #${ticketId}</p>
              <hr style="border-color: #333;" />
              <p><strong>Client:</strong> ${name} | <a href="tel:${phone}" style="color:#F59E0B;">${phone}</a> | <a href="mailto:${email}" style="color:#FAFAFA;">${email}</a></p>
              <p><strong>Date:</strong> ${eventDate} | <strong>Guests:</strong> ${guestCount}</p>
              <p><strong>Package:</strong> ${packageName} (${packageId})</p>
              <p><strong>Service:</strong> ${serviceStyle}</p>
              <p><strong>Venue/Address:</strong> ${deliveryAddress}</p>
              ${selectedProteins.length ? `<p><strong>Meats:</strong> ${selectedProteins.join(', ')}</p>` : ''}
              ${selectedSides.length ? `<p><strong>Sides:</strong> ${selectedSides.join(', ')}</p>` : ''}
              ${notes ? `<p><strong>Notes:</strong> ${notes}</p>` : ''}
            </div>
          </div>
        `;

        const clientHtml = `
          <div style="font-family: sans-serif; background: #0A0A0A; color: #FAFAFA; padding: 20px;">
            <div style="max-width: 600px; margin: 0 auto; background: #121212; border: 1px solid rgba(255,255,255,0.15); padding: 32px; border-radius: 16px;">
              <h1 style="color: #F59E0B;">All The Smoke BBQ &amp; Catering</h1>
              <h2>We Received Your Inquiry, ${name}!</h2>
              <p>Ticket: <strong>#${ticketId}</strong> for <strong>${eventDate}</strong> (${guestCount} Guests).</p>
              <p>Marion Bolden and the crew are reviewing pitmaster capacity and will follow up with your customized proposal within 12 business hours.</p>
              <p>Direct line: <strong>(773) 707-9988</strong> | Hub: Chicago&rsquo;s Northwest Side</p>
            </div>
          </div>
        `;

        // Dispatch A: Admin Kitchen Notification (Sender: info@allthesmokecatering.com)
        await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: {
            'api-key': brevoApiKey,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            sender: {
              name: 'ATS Smokehouse Dispatch',
              email: env.BREVO_SENDER_EMAIL || 'info@allthesmokecatering.com',
            },
            replyTo: { email: email, name: name },
            to: [{ email: 'boldenmarion83@gmail.com', name: 'Marion Bolden' }],
            cc: [{ email: 'bbqcateringking83@gmail.com', name: 'ATS Kitchen' }],
            subject: `🔥 NEW CATERING QUOTE #${ticketId}: ${name} (${guestCount} Guests) - ${eventDate}`,
            htmlContent: adminHtml,
          }),
        });

        // Dispatch B: Client Auto-Responder (Sender: marion@allthesmokecatering.com)
        await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: {
            'api-key': brevoApiKey,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            sender: {
              name: 'Marion Bolden | All The Smoke',
              email: env.BREVO_SENDER_EMAIL || 'marion@allthesmokecatering.com',
            },
            replyTo: { email: 'marion@allthesmokecatering.com', name: 'Marion Bolden' },
            to: [{ email: email, name: name }],
            subject: `Smokehouse Inquiry Received #${ticketId} | All The Smoke BBQ & Catering`,
            htmlContent: clientHtml,
          }),
        });
      } catch (e) {
        console.warn('Brevo dispatch error:', e);
      }
    }

    // 4. Persist lead to Supabase `allthesmoke.leads` (non-blocking)
    let dbSaved = false;
    let dbError = null;
    try {
      const zipMatch = String(deliveryAddress || '').match(/\b\d{5}\b/);
      const notesLines = [
        `Ticket: #${ticketId}`,
        `Service Style: ${serviceStyle}`,
        `Venue/Address: ${deliveryAddress}`,
        selectedProteins.length ? `Proteins: ${selectedProteins.join(', ')}` : '',
        rawData.selectedSides && Array.isArray(rawData.selectedSides) && rawData.selectedSides.length
          ? `Sides: ${rawData.selectedSides.join(', ')}`
          : '',
        notes ? `Client Notes: ${notes}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const parsedTotal = Number(rawData.estimatedTotal);
      const leadPayload = {
        id: crypto.randomUUID(),
        client_name: name,
        client_email: email,
        client_phone: phone,
        event_date: eventDate,
        event_type: rawData.eventType || serviceStyle,
        guest_count: guestCount,
        package_interest: packageName,
        zip_code: rawData.zipCode || (zipMatch ? zipMatch[0] : ''),
        estimated_total: Number.isFinite(parsedTotal) && parsedTotal > 0 ? parsedTotal : null,
        notes: notesLines,
        status: 'new',
        source: rawData.source || 'catering_quote_form',
      };

      const dbRes = await supabaseRequest(env, 'leads', {
        method: 'POST',
        body: leadPayload,
      });
      dbSaved = dbRes.ok;
      dbError = dbRes.error || null;
      if (!dbRes.ok) {
        console.warn('Supabase lead insert failed:', dbRes.error);
      }
    } catch (dbErr) {
      dbError = dbErr?.message || 'Unknown DB error';
      console.warn('Supabase lead insert error:', dbErr);
    }

    return new Response(
      JSON.stringify({
        success: true,
        ticketId,
        dbSaved,
        dbError,
        message: 'Catering quote submitted successfully. Marion Bolden will contact you within 12 business hours.',
        orderSummary: {
          client: name,
          email,
          phone,
          eventDate,
          guestCount,
          package: packageName,
          serviceStyle,
        },
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
