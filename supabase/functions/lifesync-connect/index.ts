import push from "npm:web-push@3.6.7"
import {totals} from "./health.ts"
const env=(k:string)=>Deno.env.get(k)||""
const service=env("SUPABASE_SERVICE_ROLE_KEY")
const api=env("SUPABASE_URL")
const origin=env("LIFESYNC_ORIGIN")||"https://lifesync-world-11.vercel.app"
const redirect_uri=origin+"/health/callback"
const client_id=env("GOOGLE_HEALTH_CLIENT_ID"),client_secret=env("GOOGLE_HEALTH_CLIENT_SECRET")
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization,x-client-info,apikey,content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store"}
const reply=(v:unknown,status=200)=>Response.json(v,{headers,status})
async function db(op:string,data:object={}){
 const r=await fetch(api+"/rest/v1/rpc/lifesync_worker",{method:"POST",headers:{"Content-Type":"application/json",apikey:service,Authorization:"Bearer "+service},body:JSON.stringify({req:{...data,op}})})
 if(!r.ok) throw Error("worker")
 return r.json()
}
const allowed=(url:string)=>{
 const u=new URL(url)
 return u.protocol==="https:"&&!u.port&&!u.username&&!u.password&&
 /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)$/.test(u.hostname)
}
async function send(sub:any,keys:any){
 if(!allowed(sub.endpoint)) throw Error("endpoint")
 const req=push.generateRequestDetails(sub,"reminder",{TTL:600,vapidDetails:{subject:origin,...keys}})
 const res=await fetch(req.endpoint,{method:"POST",headers:req.headers,body:req.body,redirect:"error"})
 if([404,410].includes(res.status))await db("expired",{endpoint:sub.endpoint})
 if(!res.ok) throw Error("delivery")
}
async function google(data:Record<string,string>){
 const res=await fetch("https://oauth2.googleapis.com/token",{method:"POST",body:new URLSearchParams({...data,client_id,client_secret})})
 const v=await res.json()
 if(!res.ok||!v.access_token) throw Error("google")
 return v
}
Deno.serve(async request=>{
 if(request.method==="OPTIONS") return new Response(null,{headers})
 if(request.method!=="POST") return reply({},405)
 try {
 const input=await request.json(),op=input.op
 if(op==="due"){
   const subs=await db("due",{secret:input.secret})
   if(!subs.length)return reply({ok:true})
   const keys=await db("keys",{keys:push.generateVAPIDKeys()})
   const result=await Promise.allSettled(subs.map((s:any)=>send(s,keys)))
   return reply({errors:result.filter(r=>r.status==="rejected").length})
 }
 if(request.headers.get("origin")!==origin) return reply({},403)
 const auth=request.headers.get("Authorization")
 if(!auth?.startsWith("Bearer "))return reply({},401)
 const h={apikey:env("SUPABASE_ANON_KEY"),Authorization:auth,"Content-Type":"application/json"}
 const [user,seat]=await Promise.all([fetch(api+"/auth/v1/user",{headers:h}),fetch(api+"/rest/v1/rpc/lifesync",{method:"POST",headers:h,body:JSON.stringify({request:{action:"check"}})})])
 if(!user.ok||!seat.ok) return reply({},403)
 const uid=(await user.json()).id
 if(!uid) return reply({},403)
 const ready=!!(client_id&&client_secret)
 if(op==="status")return reply({ready})
 if(op==="key"||op==="push"){
   const keys=await db("keys",{keys:push.generateVAPIDKeys()})
   if(op==="key")return reply({key:keys.publicKey})
   const sub=input.sub
   if(!sub||JSON.stringify(sub).length>3500||!allowed(sub.endpoint)||sub.endpoint.length>1700||!sub.keys?.auth||!sub.keys?.p256dh)return reply({},400)
   // No user-supplied text or arbitrary outbound hosts.
   await db("push",{uid,sub})
   try{await send(sub,keys)}catch{await db("unpush",{uid,endpoint:sub.endpoint});throw Error("push")}
   return reply({ok:true})
 }
 if(op==="unpush"||op==="device")return reply({active:await db(op,{uid,endpoint:input.endpoint})})
 if(op==="disconnect"){
  const token=await db("token",{uid})
  await db("disconnect",{uid})
  const revoked=token?await fetch("https://oauth2.googleapis.com/revoke",{method:"POST",body:new URLSearchParams({token})}).then(r=>r.ok).catch(()=>false):true
  return reply({ok:true,revoked})
 }
 if(!ready)return reply({ready:false},503)
 if(op==="start"){
   const nonce=crypto.randomUUID()
   await db("start",{nonce,uid})
   return reply({url:"https://accounts.google.com/o/oauth2/v2/auth?"+new URLSearchParams({client_id,redirect_uri,response_type:"code",prompt:"consent",access_type:"offline",state:nonce,scope:"https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly"})})
 }
 if(!["finish","sync"].includes(op))return reply({},400)
 const finish=op==="finish"
 if(finish)await db("verify",{uid,nonce:input.state})
 const previous=finish?undefined:await db("token",{uid})
 const g=await google(finish?{code:input.code,redirect_uri,grant_type:"authorization_code"}:{refresh_token:previous,grant_type:"refresh_token"})
 if(finish&&!g.refresh_token) throw Error("grant")
 const data=await totals(g.access_token)
 const days=await db("sync",{uid,token:g.refresh_token,previous,...data})
 return reply({days})
 }catch{return reply({error:"Connection could not be completed."},400)}
})
