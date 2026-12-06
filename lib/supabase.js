// ponytail: shared Supabase client (browser-side) for owner pages
import { createClient } from '@supabase/supabase-js';
export const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://iubxycckgrplbpdbncfk.supabase.co',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_L92hXORLG-Df4WiZxVq-6Q_X3AB47yl'
);
