import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = "https://mstzxhutwdyztmgfmofe.supabase.co";
const supabaseKey = "sb_publishable_wldF58gry_3DVgJgb1NftA_3CMZW2RF";

export const supabase = createClient(
    supabaseUrl,
    supabaseKey
);