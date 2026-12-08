import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const paystackSecretKey = Deno.env.get('PAYSTACK_SECRET_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    if (!paystackSecretKey) throw new Error('Payment service is not configured');

    const supabase = createClient(supabaseUrl, supabaseKey);
    const { amount, email, donorName, donorMessage, isAnonymous } = await req.json();
    const numericAmount = Number(amount);
    const normalizedEmail = String(email || '').trim();

    if (!Number.isFinite(numericAmount) || numericAmount <= 0 || !normalizedEmail) {
      throw new Error('A valid amount and email address are required');
    }

    const { data: supportPayment, error: insertError } = await supabase
      .from('platform_support_payments')
      .insert({
        amount: numericAmount,
        currency: 'NGN',
        donor_email: normalizedEmail,
        donor_name: isAnonymous ? 'Anonymous' : (String(donorName || '').trim() || 'Supporter'),
        donor_message: String(donorMessage || '').trim() || null,
        is_anonymous: Boolean(isAnonymous),
        payment_status: 'pending',
      })
      .select('id')
      .single();

    if (insertError || !supportPayment) throw insertError || new Error('Could not create support payment');

    const origin = req.headers.get('origin') || 'https://my-townpedia001-6p2k.vercel.app';
    const paystackResponse = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${paystackSecretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: normalizedEmail,
        amount: Math.round(numericAmount * 100),
        currency: 'NGN',
        reference: supportPayment.id,
        metadata: {
          payment_type: 'platform_support',
          support_payment_id: supportPayment.id,
          donor_name: isAnonymous ? 'Anonymous' : (String(donorName || '').trim() || 'Supporter'),
        },
        callback_url: `${origin}/support?support_id=${supportPayment.id}`,
      }),
    });

    const paystackData = await paystackResponse.json();
    if (!paystackData.status) throw new Error(paystackData.message || 'Failed to initialize payment');

    await supabase
      .from('platform_support_payments')
      .update({ payment_reference: paystackData.data.reference })
      .eq('id', supportPayment.id);

    return new Response(JSON.stringify({ authorizationUrl: paystackData.data.authorization_url, reference: paystackData.data.reference, supportPaymentId: supportPayment.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in platform-support-initialize:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Payment initialization failed' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
