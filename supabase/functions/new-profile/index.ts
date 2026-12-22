import {createClient} from "npm:@supabase/supabase-js@2.121.0"
// Only creates a fresh pseudonymous identity. Never accepts a caller-provided account.
Deno.serve(async req=>{
 const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"apikey, authorization, content-type, x-client-info","Cache-Control":"no-store"}
 const reply=(status:number,data:unknown={})=>Response.json(data,{headers,status})
 if(req.method==="OPTIONS")return reply(200)
 if(req.method!=="POST")return reply(405)
 const keys=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}")
 const key=req.headers.get("apikey")
 if(!key||!Object.values(keys).includes(key))return reply(401)
 const admin=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}})
 const {data,error}=await admin.rpc("reserve_sync_slot")
 if(error)return reply(503)
 if(!data)return reply(429)
 const id=crypto.randomUUID()
 const password=crypto.randomUUID()
 const result=await admin.auth.admin.createUser({email:id+"@profiles.kreddo.invalid",password,email_confirm:true})
 if(result.error)return reply(502)
 return reply(200,{code:id+"."+password})
})
