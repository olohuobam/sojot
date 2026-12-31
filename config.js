// Public values only. Both are safe in the browser: the database rules decide who can write.
window.SOJOT_CONFIG = {
  supabaseUrl: 'https://nulhrqjwhsnewoarlobi.supabase.co',      // https://xxxx.supabase.co
  supabaseAnonKey: 'sb_publishable_dfZh4wXLJcz_-DTirxmSEQ_SNsXeaV7',  // the "anon" / "publishable" key, never the service key
  paystack: false       // set true once PAYSTACK_SECRET_KEY is set on Vercel
};
