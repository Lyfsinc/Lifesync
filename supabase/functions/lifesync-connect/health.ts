// Read-only, civil-day totals. Missing measurements stay missing.
export function toDay(date: any) {
  return [date.year, String(date.month).padStart(2,"0"),String(date.day).padStart(2,"0")].join("-")
}
export function civil(day:string){
 const [year,month,d]=day.split("-").map(Number)
 return {date:{year,month,day:d},time:{hours:0,minutes:0,seconds:0,nanos:0}}
}
export async function totals(access:string, now=Date.now(), request=fetch){
 const day=(i:number)=>new Date(now+19800000+i*86400000).toISOString().slice(0,10)
 const start=day(-13),end=day(1)
 const rows:Record<string,Record<string,number>>={}
 await Promise.all(["steps","distance","active-minutes"].map(async kind=>{
  let pageToken=""
  do{
   const response=await request("https://health.googleapis.com/v4/users/me/dataTypes/"+kind+"/dataPoints:dailyRollUp",{
    method:"POST", headers:{Authorization:"Bearer "+access,"Content-Type":"application/json"},
    body:JSON.stringify({range:{start:civil(start),end:civil(end)},windowSizeDays:1,pageSize:14,pageToken})
   })
   if(!response.ok) throw Error("rollup")
   const result=await response.json()
   for(const point of result.rollupDataPoints||[]){
     const key=toDay(point.civilStartTime.date)
     if(key<start||key>=end) continue
     const levels=point.activeMinutes?.activeMinutesRollupByActivityLevel
     const value=kind==="steps"?point.steps?.countSum:kind==="distance"?point.distance?.millimetersSum:
       levels?.length ? levels.reduce((n:number,l:any)=>n+Number(l.activeMinutesSum||0),0):undefined
     if(value==null) continue
     const field=kind==="active-minutes"?"active":kind
     if(!Number.isFinite(+value)||+value<0) throw Error("invalid total")
     ;(rows[key]??={})[field]=field==="distance"?Math.round(+value/10000)/100:+value
   }
   pageToken=result.nextPageToken||""
  }while(pageToken)
 }))
 return {start,rows}
}
