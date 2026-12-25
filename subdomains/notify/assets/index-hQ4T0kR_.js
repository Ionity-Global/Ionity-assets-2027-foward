import{initializeApp as Be}from"https://www.gstatic.com/firebasejs/11.3.1/firebase-app.js";import{getAuth as Ue,GoogleAuthProvider as K,signOut as _e,signInWithPopup as ue,onAuthStateChanged as et}from"https://www.gstatic.com/firebasejs/11.3.1/firebase-auth.js";(function(){const a=document.createElement("link").relList;if(a&&a.supports&&a.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))s(o);new MutationObserver(o=>{for(const i of o)if(i.type==="childList")for(const c of i.addedNodes)c.tagName==="LINK"&&c.rel==="modulepreload"&&s(c)}).observe(document,{childList:!0,subtree:!0});function n(o){const i={};return o.integrity&&(i.integrity=o.integrity),o.referrerPolicy&&(i.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?i.credentials="include":o.crossOrigin==="anonymous"?i.credentials="omit":i.credentials="same-origin",i}function s(o){if(o.ep)return;o.ep=!0;const i=n(o);fetch(o.href,i)}})();const tt=typeof window<"u"&&window.location.hostname==="notify.ionity.co.za",ze={projectId:"ionity-notify",appId:"1:656338778602:web:15e815d2b195dd78ef5a93",storageBucket:"ionity-notify.firebasestorage.app",apiKey:"AIzaSyBBUlaVohZLev_qe2XYCRji7BKsThPlFS8",authDomain:tt?"notify.ionity.co.za":"ionity-notify.firebaseapp.com",messagingSenderId:"656338778602"},je=["ionity.digital","ionity.today","ionity.co.za"];function at(t){if(!t||typeof t!="string")return!1;const a=t.trim().toLowerCase().split("@");return a.length!==2||!a[0]?!1:je.includes(a[1])}const nt=Be(ze),F=Ue(nt),st=Be(ze,"ionity-gmail-oauth"),Ae=Ue(st),Fe=new K;Fe.setCustomParameters({prompt:"select_account"});async function ot(){const t=await ue(F,Fe),a=K.credentialFromResult(t);return a!=null&&a.accessToken&&sessionStorage.setItem("ionity_gdrive_token",a.accessToken),t}async function ne(t=""){var u;const a=new K;a.addScope("https://www.googleapis.com/auth/gmail.send"),a.addScope("https://www.googleapis.com/auth/contacts.readonly"),a.addScope("https://www.googleapis.com/auth/contacts.other.readonly");const n={prompt:"consent select_account"};t&&(n.login_hint=t),a.setCustomParameters(n);const s=await ue(Ae,a),o=K.credentialFromResult(s),i=(o==null?void 0:o.accessToken)||"",c=(((u=s.user)==null?void 0:u.email)||t||"").trim().toLowerCase();if(await _e(Ae).catch(()=>{}),!i)throw new Error("Gmail OAuth 2.0 access token was not granted.");const m=Date.now()+3300*1e3,l={gmailAddress:c,accessToken:i,expiresAtMs:m};return localStorage.setItem("ionity_gmail_oauth",JSON.stringify(l)),l}function se(){try{const t=localStorage.getItem("ionity_gmail_oauth");if(!t)return null;const a=JSON.parse(t);return!(a!=null&&a.accessToken)||Number(a.expiresAtMs||0)<=Date.now()+3e4?null:a}catch{return null}}function it(){localStorage.removeItem("ionity_gmail_oauth")}async function rt(t){const a=new Map,n={Authorization:`Bearer ${t}`},s=(o,i)=>{var c,m;for(const l of o||[]){const u=(l.emailAddresses||[])[0],d=String((u==null?void 0:u.value)||"").trim().toLowerCase();if(!d||!d.includes("@"))continue;const g=String(((c=(l.names||[])[0])==null?void 0:c.displayName)||"").trim()||d.split("@")[0],S=(l.organizations||[])[0],f=[S==null?void 0:S.title,S==null?void 0:S.name].filter(Boolean).join(" · "),h=String(((m=(l.phoneNumbers||[])[0])==null?void 0:m.value)||"").trim();a.has(d)||a.set(d,{name:g,email:d,role:f,phone:h,groupName:i})}};try{const o=await fetch("https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,organizations,phoneNumbers&pageSize=200",{headers:n});if(o.ok){const i=await o.json();s(i.connections,"Google Contacts")}}catch{}try{const o=await fetch("https://people.googleapis.com/v1/otherContacts?readMask=names,emailAddresses,phoneNumbers&pageSize=200",{headers:n});if(o.ok){const i=await o.json();s(i.otherContacts,"Recent Gmail")}}catch{}return Array.from(a.values())}function Q(t){const a=new TextEncoder().encode(String(t??""));let n="";for(let s=0;s<a.length;s++)n+=String.fromCharCode(a[s]);return btoa(n)}function lt(t){return Q(t).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"")}async function Ee({accessToken:t,fromEmail:a,fromName:n,toList:s,ccList:o=[],subject:i,plainText:c,htmlBody:m}){var x;if(!t)throw new Error("Connect Gmail OAuth 2.0 first.");if(!Array.isArray(s)||s.length===0)throw new Error("Select at least one recipient contact.");const l=T=>{if(typeof T=="string")return T;const k=String(T.name||"").replace(/["<>]/g,"").trim();return k?`"${k}" <${T.email}>`:T.email},u=`ionity_tasker_${Date.now()}_${Math.random().toString(36).slice(2,9)}`,d=`=?UTF-8?B?${Q(i)}?=`,S=[`From: ${n?`"${String(n).replace(/["<>]/g,"")}" <${a}>`:a}`,`To: ${s.map(l).join(", ")}`,...o.length>0?[`Cc: ${o.map(l).join(", ")}`]:[],`Subject: ${d}`,"MIME-Version: 1.0",`Content-Type: multipart/alternative; boundary="${u}"`,"",`--${u}`,'Content-Type: text/plain; charset="UTF-8"',"Content-Transfer-Encoding: base64","",Q(c),"",`--${u}`,'Content-Type: text/html; charset="UTF-8"',"Content-Transfer-Encoding: base64","",Q(m),"",`--${u}--`],f=lt(S.join(`\r
`)),h=await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send",{method:"POST",headers:{Authorization:`Bearer ${t}`,"Content-Type":"application/json"},body:JSON.stringify({raw:f})}),C=await h.json().catch(()=>({}));if(!h.ok){const T=((x=C==null?void 0:C.error)==null?void 0:x.message)||`Gmail send failed (${h.status})`,k=new Error(T);throw k.status=h.status,k}return C}async function Ce(){var s;const t=new K;t.addScope("https://www.googleapis.com/auth/drive.file"),(s=F.currentUser)!=null&&s.email&&t.setCustomParameters({login_hint:F.currentUser.email});const a=await ue(F,t),n=K.credentialFromResult(a);if(!(n!=null&&n.accessToken))throw new Error("Google Drive token not granted");return sessionStorage.setItem("ionity_gdrive_token",n.accessToken),sessionStorage.setItem("ionity_gdrive_ready","1"),n.accessToken}async function ct({streamName:t,logContent:a,csvContent:n}){var g,S;let s=sessionStorage.getItem("ionity_gdrive_ready")==="1"?sessionStorage.getItem("ionity_gdrive_token"):null;s||(s=await Ce());const o=async(f,h={})=>{const C=new Headers(h.headers||{});C.set("Authorization",`Bearer ${s}`);let x=await fetch(f,{...h,headers:C});return(x.status===401||x.status===403)&&(s=await Ce(),C.set("Authorization",`Bearer ${s}`),x=await fetch(f,{...h,headers:C})),x},i=encodeURIComponent("name = 'Ionity Notify Logs' and mimeType = 'application/vnd.google-apps.folder' and trashed = false"),m=await(await o(`https://www.googleapis.com/drive/v3/files?q=${i}&fields=files(id,name)`)).json();let l=(S=(g=m==null?void 0:m.files)==null?void 0:g[0])==null?void 0:S.id;l||(l=(await(await o("https://www.googleapis.com/drive/v3/files",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:"Ionity Notify Logs",mimeType:"application/vnd.google-apps.folder"})})).json()).id);const u=String(t).replace(/[^A-Za-z0-9_-]+/g,"-"),d=async(f,h,C)=>{var U,_;const x=encodeURIComponent(`name = '${f}' and '${l}' in parents and trashed = false`),k=await(await o(`https://www.googleapis.com/drive/v3/files?q=${x}&fields=files(id)`)).json(),M=(_=(U=k==null?void 0:k.files)==null?void 0:U[0])==null?void 0:_.id,P="ionity_notify_drive_boundary_"+Date.now(),N=`--${P}\r
Content-Type: application/json; charset=UTF-8\r
\r
${JSON.stringify(M?{name:f,mimeType:h}:{name:f,mimeType:h,parents:[l]})}\r
--${P}\r
Content-Type: ${h}; charset=UTF-8\r
\r
${C}\r
--${P}--`,A=M?`https://www.googleapis.com/upload/drive/v3/files/${M}?uploadType=multipart`:"https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",w=await o(A,{method:M?"PATCH":"POST",headers:{"Content-Type":`multipart/related; boundary=${P}`},body:N});if(!w.ok)throw new Error(`Drive upload failed (${w.status})`)};return await d(`IonityNotify-${u}-Logs.log`,"text/plain",a),await d(`IonityNotify-${u}-History.csv`,"text/csv",n),{folderName:"Ionity Notify Logs"}}async function me(){return _e(F)}async function y(t,a={}){const n=F.currentUser;if(!n)throw new Error("Not signed in");const s=await n.getIdToken(),o=new Headers(a.headers||{});o.set("Authorization",`Bearer ${s}`),a.body&&!o.has("Content-Type")&&o.set("Content-Type","application/json");const i=await fetch(`/api/v1${t}`,{...a,headers:o}),c=await i.json().catch(()=>({}));if(!i.ok)throw new Error(c.error||`Request failed (${i.status})`);return c}const Le=["87,70,227","123,110,240","0,179,156","0,169,212","26,88,166"],Ne=170;function qe(t){if(!t)return null;const a=t.getContext("2d");if(!a)return null;const n=window.matchMedia("(prefers-reduced-motion: reduce)").matches;let s=0,o=0,i=1,c=0,m=!1,l=0,u=[];const d={x:-9999,y:-9999,active:!1};function g(L){const N=Math.random();return{x:Math.random()*s,y:L,vx:0,vy:0,rise:.06+N*.3,len:2.5+N*7,wid:1+N*1.55,col:Le[Math.random()*Le.length|0],a:.11+N*.34,ph:Math.random()*Math.PI*2,ang:-Math.PI/2}}function S(){const L=Math.round(Math.min(440,Math.max(110,s*o/11200)));u=Array.from({length:L},()=>g(Math.random()*o))}function f(){i=Math.min(2,window.devicePixelRatio||1),s=t.clientWidth||window.innerWidth,o=t.clientHeight||window.innerHeight,t.width=Math.round(s*i),t.height=Math.round(o*i),a.setTransform(i,0,0,i,0,0),S(),(n||!m)&&C()}function h(L,N){const A=N/16.7;for(const w of u){const U=Math.sin(w.x*.0035+L*22e-5)*.55+Math.cos(w.y*.003-L*17e-5)*.35;let _=-Math.PI/2+U*.6;if(w.vx+=(Math.sin(L*6e-4+w.ph)*.03+U*.02)*A,d.active){const q=w.x-d.x,W=w.y-d.y,z=Math.hypot(q,W);if(z<Ne&&z>.1){const J=(1-z/Ne)**2*1.6*A;w.vx+=q/z*J,w.vy+=W/z*J,_=Math.atan2(W,q)}}w.vx*=.92,w.vy*=.92,w.x+=w.vx*A,w.y+=(w.vy-w.rise)*A;let j=_-w.ang;j=Math.atan2(Math.sin(j),Math.cos(j)),w.ang+=j*Math.min(1,.08*A),w.y<-12&&Object.assign(w,g(o+12)),w.x<-12?w.x=s+12:w.x>s+12&&(w.x=-12)}}function C(){a.clearRect(0,0,s,o),a.lineCap="round";const N=document.documentElement.getAttribute("data-theme")==="dark"?1.25:1;for(const A of u){const w=Math.cos(A.ang)*A.len*.5,U=Math.sin(A.ang)*A.len*.5;a.strokeStyle=`rgba(${A.col},${Math.min(.62,A.a*N)})`,a.lineWidth=A.wid,a.beginPath(),a.moveTo(A.x-w,A.y-U),a.lineTo(A.x+w,A.y+U),a.stroke()}}function x(L){if(!m)return;const N=Math.min(48,l?L-l:16.7);l=L,h(L,N),C(),c=requestAnimationFrame(x)}const T=L=>{const N=t.getBoundingClientRect();d.x=L.clientX-N.left,d.y=L.clientY-N.top,d.active=!0},k=()=>{d.active=!1},M=()=>{document.hidden?P.pause():t.isConnected&&P.resume()},P={resume(){(t.clientWidth!==s||t.clientHeight!==o)&&f(),!(n||m)&&(m=!0,l=0,c=requestAnimationFrame(x))},pause(){m=!1,cancelAnimationFrame(c)},stop(){P.pause(),window.removeEventListener("resize",f),window.removeEventListener("pointermove",T),document.removeEventListener("pointerleave",k),document.removeEventListener("visibilitychange",M)}};return window.addEventListener("resize",f),window.addEventListener("pointermove",T,{passive:!0}),document.addEventListener("pointerleave",k),document.addEventListener("visibilitychange",M),f(),P.resume(),P}const re=[{key:"task_assignment",name:"Executive Task Assignment",badge:"ACTION REQUIRED",accent:"#5746e3",accent2:"#00b39c",desc:"Numbered task checklist with priority badges, due date & action callout.",subjectPattern:"[Action Required] {{count}} Assigned Task(s) — {{stream}}",introText:"Please review and action the following assigned items from Ionity Notify. Reply to confirm once completed.",footerText:"Assigned via Ionity Notify Tasker · Antwerp Designs | Ionity (Pty) Ltd"},{key:"grouped_digest",name:"Grouped Reminder Brief",badge:"GROUPED BRIEF",accent:"#1a58a6",accent2:"#00a9d4",desc:"Clean operational digest organized neatly by date or priority group.",subjectPattern:"[Reminder Brief] {{count}} Grouped Notice(s) — {{date}}",introText:"Here is the current grouped summary of open reminders and operational notices.",footerText:"Operational Brief · Ionity Notify Workspace"},{key:"urgent_escalation",name:"Urgent Priority Escalation",badge:"URGENT PRIORITY",accent:"#b3261e",accent2:"#5746e3",desc:"High-visibility executive escalation banner for time-critical items.",subjectPattern:"URGENT: {{count}} Priority Item(s) Requiring Immediate Attention",introText:"Immediate attention is requested on the high-priority items listed below.",footerText:"Priority Escalation · Ionity Notify Executive Desk"},{key:"client_followup",name:"Client & Stakeholder Follow-Up",badge:"FOLLOW-UP SUMMARY",accent:"#008f7d",accent2:"#5746e3",desc:"Polished external-ready summary of agreed action points and next steps.",subjectPattern:"Follow-Up & Action Summary — {{stream}} ({{date}})",introText:"Thank you for connecting. Below is a clear summary of our agreed action items and next steps.",footerText:"Kind regards · Sent via Ionity Notify"},{key:"schedule_pack",name:"Schedule & Meeting Action Pack",badge:"SCHEDULED AGENDA",accent:"#44546a",accent2:"#00b39c",desc:"Structured agenda & preparation checklist for upcoming meetings.",subjectPattern:"Scheduled Action Pack ({{count}} Items) — {{date}}",introText:"Please find the scheduled preparation items and agenda points ahead of our upcoming session.",footerText:"Schedule & Preparation Pack · Ionity Notify"}];function D(t){return String(t??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function dt(t,a=[]){const n=re.find(o=>o.key===t);if(n)return n;const s=(a||[]).find(o=>o.templateId===t);return s?{key:s.templateId,name:s.name,badge:"CUSTOM TASKER",accent:s.accentHex||"#5746e3",accent2:"#00b39c",desc:"Custom saved account template",subjectPattern:s.subjectPattern||"[Ionity Tasker] {{count}} Reminder(s)",introText:s.introText||"Please review the following reminders:",footerText:s.footerText||"Sent via Ionity Notify Tasker"}:re[0]}function pt(t,{count:a,streamName:n,dateStr:s}){return String(t||"[Ionity Tasker] {{count}} Reminder(s)").replace(/\{\{count\}\}/gi,String(a)).replace(/\{\{stream\}\}/gi,n).replace(/\{\{date\}\}/gi,s||new Date().toLocaleDateString("en-ZA"))}function ut(t){switch(String(t||"NOTED").toUpperCase()){case"URGENT":return{bg:"#fdecea",fg:"#b3261e"};case"FOLLOW-UP":return{bg:"#fff4dc",fg:"#9a6200"};case"SCHEDULE":return{bg:"#e0f5fb",fg:"#00789a"};case"CONTEXT":return{bg:"#e5f6ee",fg:"#008f7d"};default:return{bg:"#eeecfd",fg:"#5746e3"}}}function mt({templateSpec:t,subject:a,customNote:n="",dueDate:s="",groupingMode:o="chosen",tasks:i=[],senderName:c="",senderEmail:m="",recipientNames:l=[]}){const u=l.length===1?`Hi ${l[0]},`:l.length>1&&l.length<=4?`Hi ${l.join(", ")},`:"Hello,",d=[];if(o==="by_date"){const x=new Map;for(const T of i){const k=T.dateKey||"Scheduled";x.has(k)||x.set(k,[]),x.get(k).push(T)}for(const[T,k]of Array.from(x.entries()).sort((M,P)=>P[0].localeCompare(M[0])))d.push({heading:`Date · ${T}`,items:k})}else if(o==="by_label"){const x=new Map;for(const T of i){const k=T.labelKey||"NOTED";x.has(k)||x.set(k,[]),x.get(k).push(T)}for(const[T,k]of x.entries())d.push({heading:`${T} (${k.length})`,items:k})}else d.push({heading:`Action Items (${i.length})`,items:i});const g=[`${t.badge} — ${a}`,"",u,"",t.introText,...n?["",`Note: ${n}`]:[],...s?[`Target Due Date: ${s}`]:[],""];let S=1;for(const x of d){g.push(`--- ${x.heading} ---`);for(const T of x.items)g.push(`${S}. [${T.labelKey||"NOTED"}] ${T.cleanText}${T.dateKey?` (${T.dateKey})`:""}`),S++;g.push("")}(c||m)&&g.push(`Sent by: ${c?`${c} (${m})`:m}`),g.push(t.footerText);let f=1;const h=d.map(x=>{const T=x.items.map(k=>{const M=ut(k.labelKey),P=f++;return`
            <tr>
              <td style="padding:12px 10px 12px 14px;border-bottom:1px solid #eef0f6;width:32px;vertical-align:top;font-family:'Roboto Mono',monospace;font-size:12px;font-weight:700;color:#8b93a4;">${String(P).padStart(2,"0")}</td>
              <td style="padding:12px 10px;border-bottom:1px solid #eef0f6;vertical-align:top;">
                <div style="font-size:14.5px;font-weight:500;color:#141824;line-height:1.45;">${D(k.cleanText)}</div>
                <div style="margin-top:5px;">
                  <span style="display:inline-block;padding:2px 8px;border-radius:99px;background:${M.bg};color:${M.fg};font-size:10px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;">${D(k.labelKey||"NOTED")}</span>
                  ${k.dateKey?`<span style="margin-left:8px;font-size:11.5px;color:#8b93a4;font-family:'Roboto Mono',monospace;">${D(k.dateKey)}</span>`:""}
                </div>
              </td>
            </tr>`}).join("");return`
        <div style="margin-top:18px;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.09em;text-transform:uppercase;color:#596175;margin:0 0 8px 2px;">${D(x.heading)}</div>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#ffffff;border:1px solid #e4e7ee;border-radius:12px;overflow:hidden;">
            ${T}
          </table>
        </div>`}).join(""),C=`<!doctype html>
<html>
<body style="margin:0;padding:24px 12px;background:#f3f4f8;font-family:'Roboto',-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:#141824;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:18px;border:1px solid #e4e7ee;overflow:hidden;box-shadow:0 8px 28px rgba(20,24,36,0.06);">
    <tr>
      <td style="height:5px;background:linear-gradient(90deg,${D(t.accent)},${D(t.accent2)});"></td>
    </tr>
    <tr>
      <td style="padding:26px 30px 10px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td>
              <span style="display:inline-block;padding:3px 10px;border-radius:99px;background:#eeecfd;color:${D(t.accent)};font-size:10.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">${D(t.badge)}</span>
            </td>
            <td align="right" style="font-size:11px;font-weight:700;letter-spacing:2px;color:#8b93a4;text-transform:uppercase;">IONITY · TASKER</td>
          </tr>
        </table>
        <h1 style="margin:14px 0 8px;font-size:22px;font-weight:400;letter-spacing:-0.3px;color:#141824;line-height:1.25;">${D(a)}</h1>
        <p style="margin:10px 0 6px;font-size:14.5px;color:#141824;">${D(u)}</p>
        <p style="margin:0;font-size:14px;color:#596175;line-height:1.6;">${D(t.introText)}</p>

        ${n?`<div style="margin-top:14px;padding:12px 15px;border-radius:10px;background:#f8f9fb;border-left:3px solid ${D(t.accent)};font-size:13.5px;color:#141824;line-height:1.55;">${D(n)}</div>`:""}

        ${s?`<div style="margin-top:12px;display:inline-block;padding:5px 12px;border-radius:8px;background:#fff4dc;color:#9a6200;font-size:12px;font-weight:600;">Target Due: ${D(s)}</div>`:""}

        ${h}

        <div style="margin-top:24px;padding-top:16px;border-top:1px solid #e4e7ee;font-size:12px;color:#8b93a4;line-height:1.6;">
          ${m?`<div>Dispatched by <strong style="color:#596175;">${D(c||m)}</strong> (${D(m)})</div>`:""}
          <div>${D(t.footerText)} · <a href="https://notify.ionity.co.za" style="color:${D(t.accent)};text-decoration:none;">notify.ionity.co.za</a></div>
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding:12px 30px 20px;text-align:center;font-size:10px;font-weight:700;letter-spacing:2.4px;color:#8b93a4;">BUILDING TOMORROW, TODAY</td>
    </tr>
  </table>
</body>
</html>`;return{plainText:g.join(`
`),htmlBody:C}}const le=document.getElementById("app"),e={authReady:!1,user:null,signingIn:!1,authError:"",gateTermsChecked:!0,themeMode:localStorage.getItem("ionity_notify_theme")||"light",activeTab:new URLSearchParams(window.location.search).get("connect_gmail")==="1"?"tasker":"board",mobileRailOpen:!1,accountMeta:null,gmailSession:null,streams:[],selectedStreamId:localStorage.getItem("ionity_notify_stream")||"",tasks:[],logs:[],accountLogs:[],completedLedger:[],removalRequests:[],numbers:[],devices:[],pairingCodes:[],latestGeneratedCode:null,contacts:[],customTemplates:[],taskerDispatches:[],selectedContactIds:new Set,contactSearch:"",contactGroupFilter:"ALL",selectedTaskIds:new Set,taskerInitializedSelection:!1,taskerGroupingMode:"by_date",taskerTemplateKey:"task_assignment",taskerCustomSubject:"",taskerNote:"",taskerDueDate:"",taskerCcSelf:!1,taskerSending:!1,showNewTemplateForm:!1,taskFilter:"open",labelFilter:"ALL",historySearch:"",historyMode:"all",logCategoryFilter:"all",toastMessage:""};let ee=null,ie=null,Oe=!1,De=!1,Pe="",Y=null,ce="";const te={NOTED:{key:"NOTED",title:"Noted"},CONTEXT:{key:"CONTEXT",title:"Context"},URGENT:{key:"URGENT",title:"Urgent"},"FOLLOW-UP":{key:"FOLLOW-UP",title:"Follow-up"},SCHEDULE:{key:"SCHEDULE",title:"Schedule"},DONE:{key:"DONE",title:"Done"}},ae=["NOTED","URGENT","FOLLOW-UP","SCHEDULE","CONTEXT"],gt=`IONITY NOTIFY — TERMS & CONDITIONS, SOFTWARE LICENSE & POPIA DATA POLICY (v3.0)
Effective Date: 20 December 2026
Licensor & Operator: Antwerp Designs | Ionity (Pty) Ltd — Centurion, Gauteng, 0157, Republic of South Africa (https://www.ionity.co.za)

1. ACCEPTANCE OF TERMS
By signing in to notify.ionity.co.za, installing IonityNotify-Setup.exe, or running IonityNotify.exe, you agree to these Terms & Conditions, Privacy Policy, and Data Removal Policy.

2. AUTHORIZED WORKSPACE & LICENSE
Access to the hosted portal is restricted to verified @ionity.co.za, @ionity.digital, and @ionity.today Google Workspace accounts. Ionity (Pty) Ltd grants authorized users a revocable, non-exclusive license to install and run the Windows Desktop Overlay on authorized workstations.

3. WHATSAPP BRIDGE & GMAIL OAUTH 2.0 TASKER
The desktop application runs a local WebView2 WhatsApp bridge that captures only explicit bullet points (•, -, *), contextual NOTED replies, and explicit phone commands (reminders?, done #). Gmail OAuth 2.0 (gmail.send & contacts.readonly) is used strictly at your explicit command to import contacts or dispatch templated reminder emails from your connected Gmail account.

4. PER-ACCOUNT CLOUD LOGS, COMPLETION TIMESTAMPS & LOCAL SAVING
Every task creation, completion (including exact completion timestamp and actor), Tasker email dispatch, and archive event is logged per account in encrypted Cloudflare D1 storage and can be exported or saved locally (.CSV, .JSON, .LOG) or synced to Google Drive at any time.

5. POPIA DATA REMOVAL & RIGHT TO ERASURE
Under the Protection of Personal Information Act 4 of 2013 (POPIA), you may export your data, submit a formal Data Removal Request ticket, purge your account logs, or execute an immediate full-account purge at any time from Account & Legal or https://notify.ionity.co.za/data-deletion.

6. GOVERNING LAW
Governed by the laws of the Republic of South Africa (ECTA Act 25 of 2002 & POPIA Act 4 of 2013). Contact: ai@ionity.today.
`,E={sun:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',moon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',home:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/></svg>',menu:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',send:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6l6 6-6 6"/></svg>',mail:'<svg class="btn-ic" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',download:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"/></svg>',bolt:'<svg class="btn-ic" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>',desktop:'<svg class="btn-ic" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',cloud:'<svg class="btn-ic" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M17.5 19H7a4.5 4.5 0 0 1-.4-8.98A6 6 0 0 1 18 11a3.5 3.5 0 0 1-.5 8Z"/></svg>',folder:'<svg class="btn-ic" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',shield:'<svg class="btn-ic" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M12 3l8 3.5v5.5c0 4.6-3.4 8-8 9-4.6-1-8-4.4-8-9V6.5z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',spark:'<svg class="btn-ic" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/></svg>',close:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',google:'<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>'};function ht(){Y&&(Y.stop(),Y=null)}function ge(){const t=e.themeMode==="dark"?"dark":"light";document.documentElement.setAttribute("data-theme",t),document.body.classList.toggle("theme-dark",t==="dark");const a=document.querySelector('meta[name="theme-color"]');a&&a.setAttribute("content",t==="dark"?"#090b10":"#ffffff")}ge();function We(){e.themeMode=e.themeMode==="dark"?"light":"dark",localStorage.setItem("ionity_notify_theme",e.themeMode),ge(),v()}function b(t){e.toastMessage=t,de(),ie&&clearTimeout(ie),ie=setTimeout(()=>{e.toastMessage="",de()},3400)}function de(){let t=document.getElementById("notify-toast");if(!e.toastMessage){t&&t.remove();return}t||(t=document.createElement("div"),t.id="notify-toast",t.className="toast",document.body.appendChild(t)),t.textContent=e.toastMessage}function p(t){return String(t??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function B(t){if(!t||Number(t)<=0)return"";try{return new Date(Number(t)).toLocaleString("en-ZA",{year:"numeric",month:"short",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:!1})}catch{return new Date(Number(t)).toISOString()}}function R(){const t=new Date;return`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(t.getDate()).padStart(2,"0")}`}function bt(t){const a=R(),n=new Date;n.setDate(n.getDate()-1);const s=`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`,o=new Date(`${t}T00:00:00`),i=isNaN(o.getTime())?t:o.toLocaleDateString("en-ZA",{weekday:"short",day:"numeric",month:"short",year:"numeric"});return t===a?`Today · ${i}`:t===s?`Yesterday · ${i}`:i}function yt(t){let a=String(t||"").replace(/[^\d+]/g,"");a.startsWith("00")?a="+"+a.slice(2):a.startsWith("0")&&a.length===10?a="+27"+a.slice(1):!a.startsWith("+")&&a.length>=9&&(a="+"+a);const n=a.replace(/\D/g,"");return n.length<7||n.length>15?null:{phoneE164:"+"+n,numberId:n}}function oe(t="id"){const a=new Uint8Array(8);return crypto.getRandomValues(a),`${t}_${Array.from(a,n=>n.toString(16).padStart(2,"0")).join("")}`}function ft(){const t=new Uint32Array(1);return crypto.getRandomValues(t),String(1e5+t[0]%9e5)}function vt(t){return String(t||"").split(/\r?\n/).map(a=>a.trim()).filter(Boolean).map(a=>a.replace(/^([•\-\*\u2022\u25E6\u25AA]+)\s*/,"").trim()).filter(Boolean)}function G(t){const a=String(t||"").trim(),n=a.match(/^\[(NOTED|CONTEXT|URGENT|FOLLOW-UP|SCHEDULE)\]\s*/i);if(n){const o=n[1].toUpperCase(),i=a.slice(n[0].length).trim();return{labelKey:o,cleanText:i||a}}const s=a.toLowerCase();return s.includes("!urgent")||a.includes("⚡")?{labelKey:"URGENT",cleanText:a.replace(/!urgent/gi,"").trim()}:s.includes("!call")||a.includes("📞")?{labelKey:"FOLLOW-UP",cleanText:a.replace(/!call/gi,"").trim()}:s.includes("!meet")||a.includes("📅")?{labelKey:"SCHEDULE",cleanText:a.replace(/!meet/gi,"").trim()}:s.includes("(re:")?{labelKey:"CONTEXT",cleanText:a}:{labelKey:"NOTED",cleanText:a}}function He(t,a){const n=String(a||"").replace(/^\[(NOTED|CONTEXT|URGENT|FOLLOW-UP|SCHEDULE)\]\s*/i,"").trim();return`[${te[String(t||"").toUpperCase()]?String(t).toUpperCase():"NOTED"}] ${n}`}function he(){var a;const t=se();return t?{connected:!0,gmailAddress:t.gmailAddress,accessToken:t.accessToken}:(a=e.gmailSession)!=null&&a.connected?{connected:!0,gmailAddress:e.gmailSession.gmailAddress,accessToken:""}:{connected:!1,gmailAddress:"",accessToken:""}}function kt(){return JSON.stringify({s:e.streams,sel:e.selectedStreamId,t:e.tasks,al:e.accountLogs.slice(0,50),cl:e.completedLedger.slice(0,50),con:e.contacts,tpl:e.customTemplates,dsp:e.taskerDispatches.slice(0,25),gm:e.gmailSession,rr:e.removalRequests,n:e.numbers,d:e.devices})}async function I(t=!1){var a,n,s;if(e.user)try{const o=await y("/bootstrap");if(e.accountMeta=o.account||null,e.gmailSession=o.gmailSession||null,e.streams=o.streams||[],e.numbers=o.numbers||[],e.devices=o.devices||[],e.pairingCodes=o.pairingCodes||[],e.accountLogs=o.accountLogs||[],e.completedLedger=o.completedLedger||[],e.removalRequests=o.removalRequests||[],e.contacts=o.contacts||[],e.customTemplates=o.customTemplates||[],e.taskerDispatches=o.taskerDispatches||[],e.user.email&&!((a=e.accountMeta)!=null&&a.termsAcceptance)&&Pe!==e.user.email&&(Pe=e.user.email,y("/account/terms",{method:"POST"}).catch(()=>{})),e.streams.length===0){await Ye();return}if(!e.selectedStreamId||!e.streams.some(i=>i.streamId===e.selectedStreamId)){const i=(n=e.devices[0])==null?void 0:n.primaryStreamId;e.selectedStreamId=((s=e.streams.find(c=>c.streamId===i))==null?void 0:s.streamId)||e.streams[0].streamId,localStorage.setItem("ionity_notify_stream",e.selectedStreamId)}await Ke(t),jt(),St()}catch(o){console.error("Sync error:",o)}}async function Ke(t=!1){if(!(!e.selectedStreamId||!e.user))try{const a=await y(`/streams/${encodeURIComponent(e.selectedStreamId)}/sync`);if(e.tasks=a.tasks||[],e.logs=a.logs||[],!e.taskerInitializedSelection&&e.tasks.length>0){e.taskerInitializedSelection=!0;for(const i of e.tasks.filter(c=>!c.done))e.selectedTaskIds.add(i.taskId)}const n=kt(),s=document.activeElement,o=s&&(s.tagName==="INPUT"||s.tagName==="TEXTAREA"||s.tagName==="SELECT");(t||n!==ce&&!o)&&(ce=n,v())}catch(a){console.error("Stream sync error:",a)}}function wt(){Je(),I(!0),ee=setInterval(()=>{document.visibilityState!=="hidden"&&I(!1)},8e3)}function Je(){ee&&(clearInterval(ee),ee=null)}et(F,async t=>{if(e.authReady=!0,!t){Je(),e.user=null,ce="",v();return}if(!t.emailVerified||!at(t.email)){const a=t.email||"Unknown account";await me(),e.user=null,e.authError=`Access denied for "${a}". Verified @ionity.digital, @ionity.today, or @ionity.co.za accounts only.`,v();return}e.authError="",e.user=t,wt(),v()});async function X(t,a,n,s="",o="",i=""){var c;e.selectedStreamId&&await y(`/streams/${encodeURIComponent(e.selectedStreamId)}/logs`,{method:"POST",body:JSON.stringify({level:t,event:a,message:n,taskId:i,taskText:s,labelKey:o,actor:((c=e.user)==null?void 0:c.email)||"Web",deviceName:"notify.ionity.co.za"})}).catch(()=>{})}async function xt(){var t,a,n;try{b("Opening Google OAuth 2.0 for Gmail…");const s=await ne(((t=e.user)==null?void 0:t.email)||"");await y("/gmail/session",{method:"POST",body:JSON.stringify({gmailAddress:s.gmailAddress,accessToken:s.accessToken,expiresAtMs:s.expiresAtMs})}),(n=(a=window.chrome)==null?void 0:a.webview)!=null&&n.postMessage&&window.chrome.webview.postMessage({type:"gmail_oauth_connected",gmailAddress:s.gmailAddress,accessToken:s.accessToken,expiresAtMs:s.expiresAtMs}),b(`Gmail OAuth 2.0 connected (${s.gmailAddress})`),await I(!0)}catch(s){b((s==null?void 0:s.message)||"Gmail OAuth sign-in cancelled")}}async function Tt(){it(),await y("/gmail/session",{method:"DELETE"}).catch(()=>{}),b("Disconnected Gmail OAuth 2.0"),await I(!0)}function St(){var n,s;if(De||!e.user||new URLSearchParams(window.location.search).get("connect_gmail")!=="1")return;De=!0,e.activeTab="tasker",v();const a=se();a&&((s=(n=window.chrome)==null?void 0:n.webview)!=null&&s.postMessage)&&(y("/gmail/session",{method:"POST",body:JSON.stringify(a)}).catch(()=>{}),window.chrome.webview.postMessage({type:"gmail_oauth_connected",gmailAddress:a.gmailAddress,accessToken:a.accessToken,expiresAtMs:a.expiresAtMs}))}async function $t(){var t;try{let a=se();a||(a=await ne(((t=e.user)==null?void 0:t.email)||""),await y("/gmail/session",{method:"POST",body:JSON.stringify(a)})),b("Fetching contacts from Google Contacts…");const n=await rt(a.accessToken);if(n.length===0){b("No contacts with email addresses found in Google Contacts.");return}const s=await y("/contacts",{method:"POST",body:JSON.stringify({items:n})});b(`Imported ${s.saved} contact(s) from Gmail`),await I(!0)}catch(a){b((a==null?void 0:a.message)||"Google Contacts import failed")}}async function It(t){const a=t.cName.value.trim(),n=t.cEmail.value.trim().toLowerCase(),s=t.cGroup.value.trim()||"Team",o=t.cRole.value.trim();if(!n||!n.includes("@")){b("Enter a valid contact email address.");return}await y("/contacts",{method:"POST",body:JSON.stringify({name:a||n.split("@")[0],email:n,groupName:s,role:o})}),t.reset(),b(`Saved contact ${a||n}`),await I(!0)}async function At(t){e.selectedContactIds.delete(t),await y(`/contacts/${encodeURIComponent(t)}`,{method:"DELETE"}),b("Removed contact"),await I(!0)}async function Et(t){const a=t.tplName.value.trim(),n=t.tplSubject.value.trim(),s=t.tplIntro.value.trim(),o=t.tplFooter.value.trim(),i=t.tplColor.value||"#5746e3";if(!a)return;const c=await y("/templates",{method:"POST",body:JSON.stringify({name:a,subjectPattern:n,introText:s,footerText:o,accentHex:i})});e.showNewTemplateForm=!1,e.taskerTemplateKey=c.templateId,e.taskerCustomSubject="",b(`Saved template "${a}"`),await I(!0)}async function Ct(t){confirm("Delete this custom template?")&&(await y(`/templates/${encodeURIComponent(t)}`,{method:"DELETE"}),e.taskerTemplateKey===t&&(e.taskerTemplateKey="task_assignment"),await I(!0))}function Lt(){return e.tasks.filter(t=>e.selectedTaskIds.has(t.taskId)).map(t=>{const a=G(t.text);return{taskId:t.taskId,cleanText:a.cleanText,labelKey:a.labelKey,dateKey:t.dateKey||R(),done:t.done}})}function Nt(){return e.contacts.filter(t=>e.selectedContactIds.has(t.contactId))}function Ve(){var d,g,S;const t=Lt(),a=Nt(),n=((d=e.streams.find(f=>f.streamId===e.selectedStreamId))==null?void 0:d.name)||"Ionity Notify",s=dt(e.taskerTemplateKey,e.customTemplates),o=pt(s.subjectPattern,{count:t.length,streamName:n,dateStr:R()}),i=e.taskerCustomSubject.trim()||o,m=he().gmailAddress||((g=e.user)==null?void 0:g.email)||"",l=((S=e.user)==null?void 0:S.displayName)||"",u=mt({templateSpec:s,subject:i,customNote:e.taskerNote,dueDate:e.taskerDueDate,groupingMode:e.taskerGroupingMode,tasks:t.length>0?t:[{cleanText:"Select one or more reminders on the left to preview…",labelKey:"NOTED",dateKey:R()}],senderName:l,senderEmail:m,recipientNames:a.map(f=>f.name||f.email)});return{tpl:s,autoSubject:o,finalSubject:i,chosenTasks:t,recipients:a,rendered:u}}async function Ot(){var i,c,m,l,u,d;const{tpl:t,finalSubject:a,chosenTasks:n,recipients:s,rendered:o}=Ve();if(s.length===0){b("Select at least one contact recipient first.");return}if(n.length===0){b("Select at least one reminder to send.");return}e.taskerSending=!0,v();try{let g=se();if(!g){const h=await y("/tasker");(i=h==null?void 0:h.gmailSession)!=null&&i.connected&&h.gmailSession.accessToken?(g={gmailAddress:h.gmailSession.gmailAddress,accessToken:h.gmailSession.accessToken,expiresAtMs:h.gmailSession.expiresAtMs},localStorage.setItem("ionity_gmail_oauth",JSON.stringify(g))):(g=await ne(((c=e.user)==null?void 0:c.email)||""),await y("/gmail/session",{method:"POST",body:JSON.stringify(g)}))}const S=e.taskerCcSelf&&g.gmailAddress?[{email:g.gmailAddress,name:((m=e.user)==null?void 0:m.displayName)||""}]:[];let f;try{f=await Ee({accessToken:g.accessToken,fromEmail:g.gmailAddress,fromName:((l=e.user)==null?void 0:l.displayName)||"Ionity Notify Tasker",toList:s,ccList:S,subject:a,plainText:o.plainText,htmlBody:o.htmlBody})}catch(h){if((h==null?void 0:h.status)===401||(h==null?void 0:h.status)===403)g=await ne(g.gmailAddress||((u=e.user)==null?void 0:u.email)||""),await y("/gmail/session",{method:"POST",body:JSON.stringify(g)}),f=await Ee({accessToken:g.accessToken,fromEmail:g.gmailAddress,fromName:((d=e.user)==null?void 0:d.displayName)||"Ionity Notify Tasker",toList:s,ccList:S,subject:a,plainText:o.plainText,htmlBody:o.htmlBody});else throw h}await y("/tasker/dispatches",{method:"POST",body:JSON.stringify({senderGmail:g.gmailAddress,templateKey:t.key,templateName:t.name,subject:a,recipients:s.map(h=>({name:h.name,email:h.email,groupName:h.groupName})),tasks:n,groupingMode:e.taskerGroupingMode,dueDate:e.taskerDueDate,gmailMessageId:(f==null?void 0:f.id)||""})}),b(`Sent ${n.length} reminder(s) to ${s.length} contact(s) via Gmail!`),await I(!0)}catch(g){b((g==null?void 0:g.message)||"Failed to send via Gmail")}finally{e.taskerSending=!1,v()}}async function Ye(){if(!e.user)return;const t=e.user.email.split("@")[0],a=`${t.charAt(0).toUpperCase()+t.slice(1)}'s Notices`,n=await y("/streams",{method:"POST",body:JSON.stringify({streamId:oe("stream"),name:a,description:"Personal WhatsApp & Desktop Overlay notices",color:"#5746e3"})});e.selectedStreamId=n.streamId,localStorage.setItem("ionity_notify_stream",n.streamId),await I(!0)}async function Dt(t){const a=t.streamName.value.trim(),n=t.streamDesc.value.trim(),s=t.streamColor.value||"#5746e3";if(!a)return;const o=await y("/streams",{method:"POST",body:JSON.stringify({streamId:oe("stream"),name:a,description:n,color:s})});t.reset(),e.selectedStreamId=o.streamId,localStorage.setItem("ionity_notify_stream",o.streamId),b(`Created stream "${a}"`),await I(!0)}async function Pt(t){const a=e.streams.find(n=>n.streamId===t);!a||!confirm(`Delete stream "${a.name}" and its tasks?`)||(await y(`/streams/${encodeURIComponent(t)}`,{method:"DELETE"}),b(`Deleted "${a.name}"`),await I(!0))}async function Mt(t){var m;const a=t.taskText.value,n=((m=t.taskLabel)==null?void 0:m.value)||"NOTED",s=t.taskDate.value||R();if(!e.selectedStreamId)return;const o=vt(a);if(o.length===0)return;const i=Date.now(),c=o.map((l,u)=>{const d=G(l),g=n!=="NOTED"?n:d.labelKey;return{taskId:oe("task"),text:He(g,d.cleanText).slice(0,1e3),dateKey:s,done:!1,source:"web",senderPhone:"",senderLabel:e.user.email,createdAtMs:i+u}});await y(`/streams/${encodeURIComponent(e.selectedStreamId)}/tasks`,{method:"POST",body:JSON.stringify({items:c})});for(const l of c)e.selectedTaskIds.add(l.taskId);await X("info","task_created",`Added ${c.length} notice(s): ${o[0]}`,c[0].text,n,c[0].taskId),t.taskText.value="",b(c.length>1?`Added ${c.length} notices`:"Notice added"),await I(!0)}async function Me(t,a,n=""){var c,m,l;const s=n||e.selectedStreamId;if(!s)return;const o=Date.now(),i=e.tasks.find(u=>u.taskId===t)||e.completedLedger.find(u=>u.taskId===t);if(i&&(i.done=a,i.completedAtMs=a?o:0,i.completedBy=a?((c=e.user)==null?void 0:c.email)||"Web":""),v(),await y(`/streams/${encodeURIComponent(s)}/tasks/${encodeURIComponent(t)}`,{method:"PATCH",body:JSON.stringify({done:a,completedBy:((m=e.user)==null?void 0:m.email)||"Web"})}),i){const u=G(i.text);await y(`/streams/${encodeURIComponent(s)}/logs`,{method:"POST",body:JSON.stringify({level:a?"success":"info",event:a?"task_completed":"task_reopened",message:`${a?"Completed":"Reopened"}: ${u.cleanText}`,taskId:t,taskText:i.text,labelKey:u.labelKey,actor:((l=e.user)==null?void 0:l.email)||"Web",deviceName:"notify.ionity.co.za",createdAtMs:o})}).catch(()=>{})}await I(!0)}async function Rt(t){if(!e.selectedStreamId)return;const a=e.tasks.find(c=>c.taskId===t);if(!a||a.done)return;const n=G(a.text),s=ae.indexOf(n.labelKey),o=ae[(s+1)%ae.length],i=He(o,n.cleanText);await y(`/streams/${encodeURIComponent(e.selectedStreamId)}/tasks/${encodeURIComponent(t)}`,{method:"PATCH",body:JSON.stringify({text:i})}),await X("info","label_changed",`Changed label to [${o}]: ${n.cleanText}`,i,o,t),await I(!0)}async function Gt(t){if(!e.selectedStreamId)return;e.selectedTaskIds.delete(t);const a=e.tasks.find(n=>n.taskId===t);if(await y(`/streams/${encodeURIComponent(e.selectedStreamId)}/tasks/${encodeURIComponent(t)}`,{method:"DELETE"}),a){const n=G(a.text);await X("warn","task_deleted",`Archived notice: ${n.cleanText}`,a.text,n.labelKey,t)}await I(!0)}async function Bt(t){if(!e.selectedStreamId)return;const a=e.tasks.filter(n=>n.dateKey===t&&n.done);if(a.length!==0){await y(`/streams/${encodeURIComponent(e.selectedStreamId)}/clear-done`,{method:"POST",body:JSON.stringify({dateKey:t})});for(const n of a){const s=G(n.text);await X("warn","task_deleted",`Cleared completed notice (${t}): ${s.cleanText}`,n.text,s.labelKey,n.taskId)}b(`Archived ${a.length} completed item(s)`),await I(!0)}}async function Ut(t){const a=e.accountLogs.find(s=>s.logId===t)||e.logs.find(s=>s.logId===t);if(!a||!a.taskText||!e.selectedStreamId)return;const n=a.streamId||e.selectedStreamId;await y(`/streams/${encodeURIComponent(n)}/tasks`,{method:"POST",body:JSON.stringify({taskId:oe("task"),text:a.taskText,dateKey:R(),done:!1,source:"web",senderLabel:`${e.user.email} (Restored)`})}),await X("success","task_restored",`Restored notice: ${a.taskText}`,a.taskText,a.labelKey),b("Restored notice to Active list"),await I(!0)}async function _t(t){const a=yt(t.phoneInput.value);if(!a){alert("Enter a valid WhatsApp number (e.g. +27821234567 or 0821234567).");return}const n=t.primaryStreamSelect.value,s=Array.from(t.querySelectorAll('input[name="extraStream"]:checked')).map(i=>i.value),o=Array.from(new Set([n,...s]));await y("/numbers",{method:"POST",body:JSON.stringify({numberId:a.numberId,phoneE164:a.phoneE164,label:t.labelInput.value.trim()||"WhatsApp Line",primaryStreamId:n,routedStreamIds:o})}),t.reset(),b(`Saved ${a.phoneE164}`),await I(!0)}async function zt(t){const a=e.numbers.find(n=>n.numberId===t);!a||!confirm(`Remove ${a.phoneE164}?`)||(await y(`/numbers/${encodeURIComponent(t)}`,{method:"DELETE"}),b(`Removed ${a.phoneE164}`),await I(!0))}async function Xe(){var o,i;if(!e.user)return null;let t=e.selectedStreamId||((o=e.streams[0])==null?void 0:o.streamId)||"";t||(await Ye(),t=e.selectedStreamId);const a=e.numbers[0],n=ft(),s=Date.now()+900*1e3;return await y("/pairing-codes",{method:"POST",body:JSON.stringify({code:n,phoneE164:a?a.phoneE164:"AUTO-DETECT",numberId:a?a.numberId:"auto",primaryStreamId:t,expiresAtMs:s})}),e.latestGeneratedCode={code:n,streamName:((i=e.streams.find(c=>c.streamId===t))==null?void 0:i.name)||"Notices"},n}async function jt(){var s,o,i,c;if(Oe||!e.user||e.streams.length===0)return;const t=new URLSearchParams(window.location.search),a=!!((o=(s=window.chrome)==null?void 0:s.webview)!=null&&o.postMessage);if(!a||t.get("connect_gmail")==="1"||t.get("autopair")!=="1"&&!a)return;Oe=!0;const n=await Xe();n&&((c=(i=window.chrome)==null?void 0:i.webview)!=null&&c.postMessage)&&(window.chrome.webview.postMessage({type:"auto_pair",code:n}),b("Auto-connected to IonityNotify.exe!"))}async function Ft(){var a,n;const t=await Xe();if(t){if(v(),(n=(a=window.chrome)==null?void 0:a.webview)!=null&&n.postMessage){window.chrome.webview.postMessage({type:"auto_pair",code:t}),b("Connected directly to IonityNotify.exe!");return}b(`Connecting Desktop Overlay (${t})…`),window.location.href=`ionity-notify://pair?code=${encodeURIComponent(t)}&openwa=1`}}async function qt(t){confirm("Disconnect this Windows Desktop Overlay?")&&(await y(`/devices/${encodeURIComponent(t)}`,{method:"DELETE"}),b("Disconnected desktop overlay"),await I(!0))}function Z(t,a,n){const s=new Blob([a],{type:n}),o=URL.createObjectURL(s),i=document.createElement("a");i.href=o,i.download=t,document.body.appendChild(i),i.click(),setTimeout(()=>{URL.revokeObjectURL(o),i.remove()},400)}function be(){var s,o;const t=[["Account","Status","Stream","NoticeDate","Label","Notice","CreatedTimestamp","CompletedTimestamp","CompletedByOrActor","Source"]],a=((s=e.user)==null?void 0:s.email)||"",n=new Set;for(const i of e.completedLedger){n.add(`${i.streamId}:${i.taskId}`);const c=G(i.text);t.push([a,"Completed",i.streamName||i.streamId||"",i.dateKey||"",c.labelKey,c.cleanText,B(i.createdAtMs),B(i.completedAtMs||i.updatedAtMs),i.completedBy||i.senderPhone||i.senderLabel||"",i.source||""])}for(const i of e.tasks){if(n.has(`${i.streamId}:${i.taskId}`))continue;const c=G(i.text),m=((o=e.streams.find(l=>l.streamId===i.streamId))==null?void 0:o.name)||"";t.push([a,i.done?"Completed":"Open",m,i.dateKey||"",c.labelKey,c.cleanText,B(i.createdAtMs),i.done?B(i.completedAtMs||i.updatedAtMs):"",i.completedBy||i.senderPhone||i.senderLabel||"",i.source||""])}return t.map(i=>i.map(c=>`"${String(c??"").replace(/"/g,'""')}"`).join(",")).join(`
`)}function ye(){return(e.accountLogs.length>0?e.accountLogs:e.logs).map(n=>{var i;const s=B(n.createdAtMs)||new Date().toISOString(),o=n.streamName?` [${n.streamName}]`:"";return`[${s}] [${String(n.level||"info").toUpperCase()}] [${n.event}]${o} (${n.actor||n.deviceName||((i=e.user)==null?void 0:i.email)||""}) ${n.message}`}).join(`
`)||"No account log events recorded."}function pe(){var a;const t=(((a=e.user)==null?void 0:a.email)||"account").split("@")[0];Z(`ionity-notify-${t}-completions-${R()}.csv`,be(),"text/csv;charset=utf-8")}function Ze(){var a;const t=(((a=e.user)==null?void 0:a.email)||"account").split("@")[0];Z(`ionity-notify-${t}-audit-${R()}.log`,ye(),"text/plain;charset=utf-8")}async function Re(){var t;try{b("Preparing full account archive…");const a=await y("/account/export"),n=(((t=e.user)==null?void 0:t.email)||"account").split("@")[0];Z(`ionity-notify-account-${n}-${R()}.json`,JSON.stringify(a,null,2),"application/json;charset=utf-8"),b("Downloaded full account archive (.JSON)")}catch(a){b((a==null?void 0:a.message)||"Export failed")}}async function Ge(){var t;try{b("Syncing account logs & completion ledger to Google Drive…");const a=e.streams.find(s=>s.streamId===e.selectedStreamId),n=await ct({streamName:(a==null?void 0:a.name)||((t=e.user)==null?void 0:t.email)||"Account",logContent:ye(),csvContent:be()});b(`Saved to Google Drive (/${n.folderName})`)}catch(a){b((a==null?void 0:a.message)||"Google Drive sync cancelled")}}async function V(){var t;try{const a=(((t=e.user)==null?void 0:t.email)||"account").split("@")[0],n=ye(),s=be();let o="";try{const i=await y("/account/export");o=JSON.stringify(i,null,2)}catch{}if(typeof window.showDirectoryPicker=="function"){const i=await window.showDirectoryPicker({mode:"readwrite"}),c=async(m,l)=>{const d=await(await i.getFileHandle(m,{create:!0})).createWritable();await d.write(l),await d.close()};await c(`IonityNotify-${a}-Completions-${R()}.csv`,s),await c(`IonityNotify-${a}-Audit-${R()}.log`,n),o&&await c(`IonityNotify-${a}-Archive-${R()}.json`,o),b(`Saved .CSV, .LOG & .JSON into '${i.name}'`)}else pe(),Ze()}catch(a){(a==null?void 0:a.name)!=="AbortError"&&b((a==null?void 0:a.message)||"Could not write to chosen folder")}}async function Wt(){try{const t=await y("/account/terms",{method:"POST"});b(`Confirmed Terms & Conditions (${t.termsVersion})`),await I(!0)}catch(t){b((t==null?void 0:t.message)||"Could not record Terms acceptance")}}async function Ht(t){const a=t.scope.value,n=t.reason.value.trim();try{const s=await y("/account/data-removal",{method:"POST",body:JSON.stringify({mode:"request",scope:a,reason:n})});t.reset(),b(`Removal ticket ${s.requestId} logged`),await I(!0)}catch(s){b((s==null?void 0:s.message)||"Could not submit removal request")}}async function Kt(){var t;if(confirm(`Permanently delete all cloud audit & completion logs stored for ${(t=e.user)==null?void 0:t.email}? Active streams and open tasks will remain untouched.`))try{const a=await y("/account/data-removal",{method:"POST",body:JSON.stringify({mode:"purge_logs",reason:"User self-service log purge"})});b(`Purged ${a.itemsPurged} log entries (Receipt ${a.requestId})`),await I(!0)}catch(a){b((a==null?void 0:a.message)||"Failed to purge logs")}}async function Jt(){var a,n;if(prompt(`WARNING: This permanently erases ALL streams, tasks, completion logs, contacts, templates, phone numbers, and paired workstations for ${(a=e.user)==null?void 0:a.email}.

Type DELETE to confirm immediate removal:`)==="DELETE")try{const s=await y("/account/data-removal",{method:"POST",body:JSON.stringify({mode:"purge_all",reason:"User executed full self-service account purge"})}),o=["IONITY NOTIFY — DATA REMOVAL RECEIPT (POPIA)",`Reference ID: ${s.requestId}`,`Account: ${(n=e.user)==null?void 0:n.email}`,`Processed At: ${new Date(s.processedAtMs).toISOString()}`,`Records Purged: ${s.itemsPurged}`,"Operator: Antwerp Designs | Ionity (Pty) Ltd"].join(`
`);Z(`IonityNotify-Removal-Receipt-${s.requestId}.txt`,o,"text/plain;charset=utf-8"),await me()}catch(s){b((s==null?void 0:s.message)||"Account purge failed")}}function Vt(){var a,n,s;const t=e.themeMode==="dark";le.innerHTML=`
    <section id="gate" class="gate">
      <canvas id="field" class="field" aria-hidden="true"></canvas>

      <a class="gate-lockup" href="/" aria-label="IONITY Notify">
        <img class="gate-wordmark wm-light" src="/brand/ionity-wordmark-blue.png" alt="IONITY" height="28" />
        <img class="gate-wordmark wm-dark" src="/brand/ionity-wordmark-white.png" alt="IONITY" height="28" />
        <span class="gate-product"><b>Notify</b> · <i>Tasker &amp; WhatsApp</i></span>
      </a>

      <div class="gate-top-right">
        <a class="gate-corp-pill" href="/terms">Terms</a>
        <a class="gate-corp-pill" href="/data-deletion">Data Removal</a>
        <button type="button" id="theme-btn" class="icon-btn" title="Switch light or dark">${t?E.sun:E.moon}</button>
      </div>

      <div class="gate-center">
        <div class="gate-glow" aria-hidden="true"></div>
        <h1 class="gate-title">WhatsApp Notices, Simplified<span class="dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></h1>
        <p class="gate-tag">Capture WhatsApp bullets to your Windows Desktop Overlay &amp; dispatch templated reminder packs via Gmail OAuth 2.0.</p>

        <ul class="gate-pills" aria-label="Highlights">
          <li>WhatsApp Bullet Capture</li>
          <li>Gmail OAuth 2.0 Tasker</li>
          <li>Account Completion Logs</li>
          <li>
            <svg class="pill-ic" viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M12 3l8 3.5v5.5c0 4.6-3.4 8-8 9-4.6-1-8-4.4-8-9V6.5z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>
            Authorized Ionity SSO
          </li>
        </ul>

        <div class="gate-cta-row">
          <button type="button" id="google-login-btn" class="btn-google" ${e.signingIn||!e.gateTermsChecked?"disabled":""}>
            ${E.google}
            <span>${e.signingIn?"Signing in…":"Continue with Google"}</span>
          </button>
          <a href="/downloads/IonityNotify-Setup.exe" download="IonityNotify-Setup.exe" class="btn-dl-pill" title="Official Ionity-Branded Windows Setup Wizard">
            ${E.download}
            <span>Windows Installer (.EXE)</span>
          </a>
        </div>

        <label class="gate-terms-row">
          <input type="checkbox" id="gate-terms-chk" ${e.gateTermsChecked?"checked":""} />
          <span>I agree to the <a href="/terms" target="_blank" rel="noopener">Terms &amp; Conditions</a>, <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a> &amp; <a href="/data-deletion" target="_blank" rel="noopener">Data Removal Policy</a></span>
        </label>

        <p class="gate-domains">Authorized domains: ${je.map(o=>`@${o}`).join(" · ")} · <a href="/downloads/IonityNotify.exe" download="IonityNotify.exe">Portable .EXE</a></p>
        ${e.authError?`<p class="gate-msg" role="alert">${p(e.authError)}</p>`:""}
      </div>

      <a class="gate-more" href="#gate-features">What Ionity Notify does for you <span aria-hidden="true">↓</span></a>

      <div class="gate-scroll">
        <section id="gate-features" class="lp-sec">
          <h2>Capture on WhatsApp. Assign via Gmail Tasker.</h2>
          <p class="lp-lead">Send → pin to desktop → group or choose reminders → dispatch clean templates to contacts via Gmail OAuth 2.0.</p>
          <div class="lp-grid">
            <article>
              <svg class="lp-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>
              <h3>Gmail OAuth 2.0 Tasker</h3>
              <p>Connect Gmail via OAuth 2.0, import or add contacts into groups, pick an executive template, and send grouped or chosen reminders like a tasker.</p>
            </article>
            <article>
              <svg class="lp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg>
              <h3>WhatsApp bullet &amp; context capture</h3>
              <p>Message yourself a <code>•</code> or <code>-</code> bullet, or quote any message with <code>NOTED</code> — Notify pins a native reaction and creates a dated task.</p>
            </article>
            <article>
              <svg class="lp-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2.5"/><path d="M8 20h8M12 16v4"/></svg>
              <h3>Ionity-branded Windows installer &amp; overlay</h3>
              <p>Guided Windows setup wizard with Terms agreement, Desktop &amp; Start Menu shortcuts, sheer glass overlay, and Tasker window.</p>
            </article>
          </div>
        </section>

        <footer class="lp-foot">
          <p>Authorized Ionity Workspace · Gmail OAuth 2.0 Tasker · POPIA &amp; ECTA Compliant</p>
          <p>
            © 2018–2026 Antwerp Designs | Ionity (Pty) Ltd — All Rights Reserved ·
            <a href="https://www.ionity.co.za" target="_blank" rel="noopener">ionity.co.za</a> ·
            <a href="/terms">Terms &amp; Conditions</a> ·
            <a href="/privacy">Privacy Policy</a> ·
            <a href="/data-deletion">Data Removal</a>
          </p>
          <p class="lp-motto">BUILDING TOMORROW, TODAY</p>
        </footer>
      </div>
    </section>
  `,Y=qe(document.getElementById("field")),(a=document.getElementById("theme-btn"))==null||a.addEventListener("click",We),(n=document.getElementById("gate-terms-chk"))==null||n.addEventListener("change",o=>{e.gateTermsChecked=o.target.checked;const i=document.getElementById("google-login-btn");i&&(i.disabled=!e.gateTermsChecked||e.signingIn)}),(s=document.getElementById("google-login-btn"))==null||s.addEventListener("click",async()=>{if(e.gateTermsChecked)try{e.authError="",e.signingIn=!0,v(),await ot()}catch(o){e.authError=(o==null?void 0:o.message)||"Sign-in cancelled."}finally{e.signingIn=!1,v()}})}function Yt(){var m,l;const t=(((m=e.user)==null?void 0:m.displayName)||((l=e.user)==null?void 0:l.email)||"Team").split(/[\s.@]/)[0],a=t.charAt(0).toUpperCase()+t.slice(1),n=new Date().getHours(),s=n<12?"Good morning":n<18?"Good afternoon":"Good evening",o=e.tasks.filter(u=>!u.done).length,i=e.completedLedger.length,c=he();return`
    <div class="hub">
      <canvas id="field" class="field" aria-hidden="true"></canvas>
      <div class="hub-glow" aria-hidden="true"></div>

      <div class="hub-top">
        <h1 class="hub-hello">${s}, <b>${p(a)}</b><span class="dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></h1>
        <p class="hub-sub">${o} open · ${e.contacts.length} contacts · ${e.taskerDispatches.length} Tasker dispatches${c.connected?` · Gmail: ${p(c.gmailAddress)}`:""}</p>
      </div>

      <div class="hub-cards">
        <article class="hero-card hc-purple">
          <button type="button" class="hero-open" data-tab="board">
            <span class="hero-ic"><svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg></span>
            <span class="hero-t">Notice Desk</span>
            <span class="hero-s">${o} open notices grouped by date with live WhatsApp &amp; desktop sync.</span>
          </button>
          <div class="hero-opts">
            <button type="button" data-tab="board">Open desk →</button>
          </div>
        </article>

        <article class="hero-card hc-teal">
          <button type="button" class="hero-open" data-tab="tasker">
            <span class="hero-ic"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg></span>
            <span class="hero-t">Gmail Tasker</span>
            <span class="hero-s">Choose an executive template &amp; dispatch grouped or chosen reminders to contacts via Gmail OAuth 2.0.</span>
          </button>
          <div class="hero-opts">
            <button type="button" data-tab="tasker">Open Tasker →</button>
          </div>
        </article>

        <article class="hero-card hc-blue">
          <button type="button" class="hero-open" data-tab="history">
            <span class="hero-ic"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span>
            <span class="hero-t">Account Logs &amp; Completions</span>
            <span class="hero-s">${i} timestamped completions &amp; ${e.accountLogs.length} account events — saveable locally.</span>
          </button>
          <div class="hero-opts">
            <button type="button" id="hub-local-btn">Save Locally</button>
            <button type="button" data-tab="history">Open ledger</button>
          </div>
        </article>

        <article class="hero-card hc-cyan">
          <button type="button" class="hero-open" data-tab="desktop">
            <span class="hero-ic"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg></span>
            <span class="hero-t">Ionity Setup &amp; Overlay</span>
            <span class="hero-s">Official Ionity-branded Windows Setup Wizard, glass overlay &amp; Desktop Gmail Tasker.</span>
          </button>
          <div class="hero-opts">
            <a href="/downloads/IonityNotify-Setup.exe" download="IonityNotify-Setup.exe">Download Installer</a>
            <button type="button" data-one-click-connect="1">Connect PC</button>
          </div>
        </article>
      </div>
    </div>
  `}function Xt(){const t=he(),a=Array.from(new Set(["Team","Executive","Clients","Operations",...e.contacts.map(d=>d.groupName||"Team")])),n=e.contactSearch.trim().toLowerCase(),s=e.contacts.filter(d=>!(e.contactGroupFilter!=="ALL"&&(d.groupName||"Team")!==e.contactGroupFilter||n&&!`${d.name} ${d.email} ${d.role} ${d.groupName}`.toLowerCase().includes(n))),o=e.tasks.filter(d=>!d.done),{tpl:i,autoSubject:c,chosenTasks:m,recipients:l,rendered:u}=Ve();return`
    <div class="desk-wrap wide" style="width:min(1320px,100%);">
      <!-- Top Gmail OAuth 2.0 Status & Quick Actions Bar -->
      <div class="tasker-bar">
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
          <span class="gmail-status-pill ${t.connected?"":"off"}">
            ${t.connected?`● Gmail OAuth 2.0: ${p(t.gmailAddress)}`:"○ Gmail OAuth 2.0 Not Connected"}
          </span>
          <button type="button" class="btn btn-sm ${t.connected?"":"btn-primary"}" id="btn-connect-gmail">
            ${E.google}
            <span>${t.connected?"Switch / Refresh Gmail":"Sign in to Gmail (OAuth 2.0)"}</span>
          </button>
          ${t.connected?'<button type="button" class="btn btn-sm btn-ghost" id="btn-disconnect-gmail">Disconnect</button>':""}
        </div>

        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-secondary" id="btn-import-gcontacts">Import Google Contacts</button>
          <button type="button" class="btn btn-sm" id="btn-toggle-new-tpl">${e.showNewTemplateForm?"Close Template Creator":"+ Custom Template"}</button>
        </div>
      </div>

      ${e.showNewTemplateForm?`<form id="new-template-form" class="card form-stack">
              <div class="card-header">
                <h3 class="card-title">Create Custom Tasker Email Template</h3>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr 90px;gap:10px;">
                <div>
                  <label class="field-label">Template Name</label>
                  <input name="tplName" style="width:100%;" placeholder="e.g. Friday Sprint Handover" required />
                </div>
                <div>
                  <label class="field-label">Subject Pattern (supports {{count}}, {{stream}}, {{date}})</label>
                  <input name="tplSubject" style="width:100%;" value="[Action Required] {{count}} Reminder(s) — {{stream}}" required />
                </div>
                <div>
                  <label class="field-label">Accent</label>
                  <input type="color" name="tplColor" style="width:100%;height:38px;padding:3px;" value="#5746e3" />
                </div>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                <div>
                  <label class="field-label">Intro Paragraph</label>
                  <input name="tplIntro" style="width:100%;" placeholder="Opening instructions shown above the task list…" required />
                </div>
                <div>
                  <label class="field-label">Sign-off / Footer Line</label>
                  <input name="tplFooter" style="width:100%;" value="Dispatched via Ionity Notify Tasker" />
                </div>
              </div>
              <div>
                <button type="submit" class="btn btn-primary">Save Custom Template</button>
              </div>
            </form>`:""}

      <!-- 3-Column Tasker Stage -->
      <div class="tasker-grid">
        <!-- COL 1: CONTACTS & GROUPS -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">1. People &amp; Contacts</h2>
            <span class="mode-badge">${l.length} selected</span>
          </div>
          <p class="card-desc">Add contacts or select an entire group to receive this Tasker dispatch.</p>

          <form id="add-contact-form" class="form-stack" style="margin-bottom:12px;">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">
              <input name="cName" placeholder="Full Name" required />
              <input type="email" name="cEmail" placeholder="email@company.com" required />
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:7px;">
              <input name="cGroup" list="contact-groups-dl" placeholder="Group (e.g. Team)" value="Team" />
              <datalist id="contact-groups-dl">
                ${a.map(d=>`<option value="${p(d)}"></option>`).join("")}
              </datalist>
              <input name="cRole" placeholder="Role (Optional)" />
              <button type="submit" class="btn btn-sm btn-primary">+ Add</button>
            </div>
          </form>

          <div class="pill-group" style="margin-bottom:8px;">
            <button type="button" class="filter-pill ${e.contactGroupFilter==="ALL"?"active":""}" data-cgroup="ALL">All (${e.contacts.length})</button>
            ${a.filter(d=>e.contacts.some(g=>(g.groupName||"Team")===d)).map(d=>`<button type="button" class="filter-pill ${e.contactGroupFilter===d?"active":""}" data-cgroup="${p(d)}">${p(d)}</button>`).join("")}
          </div>

          <div style="display:flex;gap:6px;margin-bottom:10px;">
            <input type="search" id="contact-search" style="flex:1;padding:6px 10px;font-size:12.5px;" placeholder="Search people…" value="${p(e.contactSearch)}" />
            <button type="button" class="btn btn-sm btn-ghost" id="btn-select-visible-contacts">Select Shown</button>
            <button type="button" class="btn btn-sm btn-ghost" id="btn-clear-contacts">Clear</button>
          </div>

          <div class="scroll-pick-list">
            ${s.length===0?'<div class="empty-box" style="padding:20px;">No contacts yet. Add above or click <strong>Import Google Contacts</strong>.</div>':s.map(d=>{const g=e.selectedContactIds.has(d.contactId);return`
                        <label class="pick-row ${g?"selected":""}">
                          <input type="checkbox" class="task-checkbox" data-pick-contact="${p(d.contactId)}" ${g?"checked":""} />
                          <div style="flex:1;min-width:0;">
                            <div style="font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${p(d.name)}</div>
                            <div class="fine mono" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${p(d.email)} · ${p(d.groupName||"Team")}</div>
                          </div>
                          <button type="button" class="task-del-btn" style="opacity:0.7;" data-del-contact="${p(d.contactId)}" title="Remove contact">${E.close}</button>
                        </label>`}).join("")}
          </div>
        </div>

        <!-- COL 2: CHOOSE OR GROUP REMINDERS -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">2. Grouped or Chosen Reminders</h2>
            <span class="mode-badge">${m.length} chosen</span>
          </div>
          <p class="card-desc">Quick-select a group of reminders or hand-pick individual items, and choose how they group in the email.</p>

          <label class="field-label">Quick-Select Reminders</label>
          <div class="pill-group" style="margin-bottom:10px;">
            <button type="button" class="filter-pill" data-qpick="all_open">All Open (${o.length})</button>
            <button type="button" class="filter-pill" data-qpick="today">Today</button>
            <button type="button" class="filter-pill" data-qpick="URGENT">Urgent Only</button>
            <button type="button" class="filter-pill" data-qpick="FOLLOW-UP">Follow-Ups</button>
            <button type="button" class="filter-pill" data-qpick="SCHEDULE">Scheduled</button>
            <button type="button" class="filter-pill" data-qpick="none">Clear</button>
          </div>

          <label class="field-label">Email Layout Grouping</label>
          <div class="pill-group" style="margin-bottom:12px;">
            <button type="button" class="filter-pill ${e.taskerGroupingMode==="by_date"?"active":""}" data-gmode="by_date">Grouped by Date</button>
            <button type="button" class="filter-pill ${e.taskerGroupingMode==="by_label"?"active":""}" data-gmode="by_label">Grouped by Priority</button>
            <button type="button" class="filter-pill ${e.taskerGroupingMode==="chosen"?"active":""}" data-gmode="chosen">Single Numbered Checklist</button>
          </div>

          <div class="scroll-pick-list" style="max-height:360px;">
            ${e.tasks.length===0?'<div class="empty-box">No notices in this stream yet.</div>':e.tasks.map(d=>{const g=G(d.text),S=e.selectedTaskIds.has(d.taskId);return`
                        <label class="pick-row ${S?"selected":""}">
                          <input type="checkbox" class="task-checkbox" data-pick-task="${p(d.taskId)}" ${S?"checked":""} />
                          <div style="flex:1;min-width:0;">
                            <div style="font-size:13.5px;font-weight:500;">${p(g.cleanText)}</div>
                            <div class="task-meta">
                              <span class="label-chip label-${p(d.done?"DONE":g.labelKey)}">${p(d.done?"Done":g.labelKey)}</span>
                              <span class="mono">${p(d.dateKey||"")}</span>
                            </div>
                          </div>
                        </label>`}).join("")}
          </div>
        </div>

        <!-- COL 3: TEMPLATE PICKER, PREVIEW & SEND -->
        <div class="card">
          <h2 class="card-title">3. Template &amp; Gmail Dispatch</h2>
          <p class="card-desc">Choose a neat executive template, customize instructions, and dispatch directly via Gmail.</p>

          <div class="tpl-cards">
            ${re.map(d=>`
              <button type="button" class="tpl-card ${e.taskerTemplateKey===d.key?"active":""}" style="--tpl-c:${p(d.accent)}" data-tpl-pick="${p(d.key)}">
                <b>${p(d.name)}</b>
                <span>${p(d.desc)}</span>
              </button>`).join("")}
            ${e.customTemplates.map(d=>`
              <button type="button" class="tpl-card ${e.taskerTemplateKey===d.templateId?"active":""}" style="--tpl-c:${p(d.accentHex||"#5746e3")}" data-tpl-pick="${p(d.templateId)}">
                <div style="display:flex;justify-content:space-between;width:100%;align-items:center;">
                  <b>${p(d.name)}</b>
                  <span data-del-tpl="${p(d.templateId)}" title="Delete template" style="color:var(--danger);font-weight:700;">×</span>
                </div>
                <span>Custom saved template</span>
              </button>`).join("")}
          </div>

          <div class="form-stack" style="margin-bottom:12px;">
            <div>
              <label class="field-label">Email Subject</label>
              <input id="tasker-subj-input" style="width:100%;" placeholder="${p(c)}" value="${p(e.taskerCustomSubject)}" />
            </div>
            <div style="display:grid;grid-template-columns:1fr 145px;gap:8px;">
              <div>
                <label class="field-label">Personal Note / Instructions (Optional)</label>
                <input id="tasker-note-input" style="width:100%;" placeholder="e.g. Please confirm by 16:00 today…" value="${p(e.taskerNote)}" />
              </div>
              <div>
                <label class="field-label">Target Due Date</label>
                <input type="date" id="tasker-due-input" class="mono" style="width:100%;" value="${p(e.taskerDueDate)}" />
              </div>
            </div>
            <label style="display:inline-flex;align-items:center;gap:7px;font-size:12.5px;color:var(--ionity-text-muted);cursor:pointer;">
              <input type="checkbox" id="tasker-cc-self" ${e.taskerCcSelf?"checked":""} />
              <span>CC a copy to my Gmail inbox</span>
            </label>
          </div>

          <label class="field-label">Live Template Preview (${p(i.name)})</label>
          <div class="email-preview-frame" style="margin-bottom:14px;">
            ${u.htmlBody}
          </div>

          <button type="button" class="btn btn-primary btn-block" id="btn-send-tasker" style="padding:11px 16px;font-size:14px;" ${e.taskerSending?"disabled":""}>
            ${E.send}
            <span>${e.taskerSending?"Sending via Gmail OAuth 2.0…":`Send ${m.length} Reminder(s) to ${l.length} Contact(s)`}</span>
          </button>
        </div>
      </div>

      ${e.taskerDispatches.length>0?`<div class="card">
              <div class="card-header">
                <h3 class="card-title">Recent Gmail Tasker Dispatches (${e.taskerDispatches.length})</h3>
              </div>
              <div style="margin-top:10px;display:grid;gap:7px;">
                ${e.taskerDispatches.slice(0,12).map(d=>`
                  <div class="list-row">
                    <div>
                      <div style="font-size:13.5px;font-weight:600;">${p(d.subject)} <span class="mode-badge">${d.taskCount} item(s)</span></div>
                      <div class="fine mono">To: ${p((d.recipients||[]).map(g=>g.email||g).join(", "))} · Template: ${p(d.templateName)} · Sent ${p(B(d.createdAtMs))} from ${p(d.senderGmail)}</div>
                    </div>
                  </div>`).join("")}
              </div>
            </div>`:""}
    </div>
  `}function Zt(){const t=e.streams.find(c=>c.streamId===e.selectedStreamId),a=e.tasks.filter(c=>!c.done).length,n=e.tasks.filter(c=>c.done).length,s=e.tasks.filter(c=>e.taskFilter==="open"&&c.done||e.taskFilter==="done"&&!c.done?!1:e.labelFilter!=="ALL"?G(c.text).labelKey===e.labelFilter:!0),o=new Map;for(const c of s){const m=c.dateKey||R();o.has(m)||o.set(m,[]),o.get(m).push(c)}const i=Array.from(o.keys()).sort((c,m)=>m.localeCompare(c));return`
    <div class="case-bar">
      <div class="case-bar-title">
        <span class="stream-dot" style="background:${p((t==null?void 0:t.color)||"#5746e3")}"></span>
        <span>${p((t==null?void 0:t.name)||"Notices")}</span>
      </div>
      <span class="case-bar-meta">${a} open · ${n} completed</span>
      <div class="spacer"></div>
      <button type="button" class="btn btn-sm btn-primary" data-tab="tasker">Send via Gmail Tasker →</button>
      <button type="button" class="btn btn-sm btn-ghost" id="desk-save-local-btn">Save Logs Locally</button>
      <button type="button" class="btn btn-sm btn-secondary" data-one-click-connect="1">Sync Desktop App</button>
    </div>

    <div class="desk-wrap">
      <form id="add-task-form" class="composer" autocomplete="off">
        <textarea id="composer-input" name="taskText" rows="1" placeholder="Add a notice or paste multi-line bullets (Enter to add, Shift+Enter for new line)…" required></textarea>
        <div class="composer-bar">
          <select name="taskLabel" class="composer-chip-select" aria-label="Priority label">
            <option value="NOTED">Label: Noted</option>
            <option value="URGENT">Label: Urgent</option>
            <option value="FOLLOW-UP">Label: Follow-up</option>
            <option value="SCHEDULE">Label: Schedule</option>
            <option value="CONTEXT">Label: Context</option>
          </select>
          <input type="date" name="taskDate" class="composer-date mono" value="${R()}" aria-label="Target date" />
          <span class="composer-hint">Enter to add · Shift+Enter for multiple bullets</span>
          <div class="spacer"></div>
          <button type="submit" class="send-btn" title="Add notice" aria-label="Add notice">${E.send}</button>
        </div>
      </form>

      <div class="filter-bar">
        <div class="pill-group">
          <button type="button" class="filter-pill ${e.taskFilter==="open"?"active":""}" data-filter="open">Open (${a})</button>
          <button type="button" class="filter-pill ${e.taskFilter==="done"?"active":""}" data-filter="done">Completed (${n})</button>
          <button type="button" class="filter-pill ${e.taskFilter==="all"?"active":""}" data-filter="all">All (${e.tasks.length})</button>
        </div>

        <div class="pill-group">
          <button type="button" class="filter-pill ${e.labelFilter==="ALL"?"active":""}" data-label-filter="ALL">All Labels</button>
          ${ae.map(c=>`<button type="button" class="filter-pill ${e.labelFilter===c?"active":""}" data-label-filter="${c}">${te[c].title}</button>`).join("")}
        </div>
      </div>

      ${i.length===0?'<div class="empty-box">No notices match this view. Send yourself a <code>•</code> or <code>-</code> bullet on WhatsApp, or type above.</div>':i.map(c=>{const m=o.get(c)||[],l=m.some(u=>u.done);return`
                  <section class="date-section">
                    <div class="date-heading">
                      <span>${p(bt(c))}</span>
                      <div style="display:flex;align-items:center;gap:10px;">
                        <span>${m.filter(u=>!u.done).length} open</span>
                        ${l?`<button type="button" class="btn btn-sm btn-ghost" data-clear-date="${p(c)}" style="text-transform:none;padding:2px 9px;font-size:11.5px;">Archive completed</button>`:""}
                      </div>
                    </div>
                    <div class="task-card-list">
                      ${m.map(u=>{var h;const d=G(u.text),g=u.done?"DONE":d.labelKey,S=te[g]||te.NOTED,f=u.done?B(u.completedAtMs||u.updatedAtMs):"";return`
                            <div class="task-item ${u.done?"done":""}">
                              <div class="task-item-left">
                                <input type="checkbox" class="task-checkbox" data-toggle-task="${p(u.taskId)}" ${u.done?"checked":""} aria-label="Mark complete" />
                                <div>
                                  <div class="task-title">${p(d.cleanText)}</div>
                                  <div class="task-meta">
                                    <span class="label-chip label-${p(g)}" data-cycle-label="${p(u.taskId)}" title="Click to cycle label">${p(S.title)}</span>
                                    ${(h=u.source)!=null&&h.startsWith("whatsapp")?`<span class="mono">WhatsApp${u.senderPhone?` · ${p(u.senderPhone)}`:""}</span>`:`<span>${p(u.source||"web")}</span>`}
                                    ${f?`<span class="mono" style="color:var(--ok);">Completed ${p(f)}</span>`:""}
                                  </div>
                                </div>
                              </div>
                              <div style="display:flex;align-items:center;gap:4px;">
                                <button type="button" class="btn btn-sm btn-ghost" style="padding:3px 8px;font-size:11px;" data-tasker-single="${p(u.taskId)}" title="Send this reminder via Gmail Tasker">Tasker ✉</button>
                                <button type="button" class="task-del-btn" data-delete-task="${p(u.taskId)}" title="Archive notice">${E.close}</button>
                              </div>
                            </div>`}).join("")}
                    </div>
                  </section>`}).join("")}
    </div>
  `}function Qt(){var m;const t=(e.historySearch||"").trim().toLowerCase(),a=e.accountLogs.length>0?e.accountLogs:e.logs,n=e.completedLedger.map(l=>{var u;return{kind:"completed_task",taskId:l.taskId,streamId:l.streamId,streamName:l.streamName||"",text:l.text,dateKey:l.dateKey,completedAtMs:l.completedAtMs||l.updatedAtMs,actor:l.completedBy||l.senderPhone||l.senderLabel||((u=e.user)==null?void 0:u.email)||""}}),s=a.filter(l=>l.event==="task_deleted"&&l.taskText),o=n.filter(l=>e.historyMode!=="deleted"&&(!t||String(l.text).toLowerCase().includes(t)||String(l.streamName).toLowerCase().includes(t))),i=s.filter(l=>e.historyMode!=="completed"&&(!t||String(l.taskText).toLowerCase().includes(t)||String(l.streamName).toLowerCase().includes(t))),c=a.filter(l=>e.logCategoryFilter==="completed"?l.event==="task_completed":e.logCategoryFilter==="wa"?String(l.event||"").startsWith("wa_")||l.event==="reminders_sent":e.logCategoryFilter==="tasks"?String(l.event||"").startsWith("task_")||l.event==="label_changed"||l.event==="tasker_email_sent":!0);return`
    <div class="desk-wrap wide">
      <div class="card" style="padding:14px 18px;">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
          <div>
            <strong style="font-size:14px;">Account Cloud Ledger · ${p(((m=e.user)==null?void 0:m.email)||"")}</strong>
            <span class="fine" style="margin-left:8px;">Stored per account in Cloudflare D1 &amp; locally saveable anytime</span>
          </div>
          <div style="display:flex;gap:7px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-primary" id="choose-local-dir-btn">Save to Local Folder</button>
            <button type="button" class="btn btn-sm btn-secondary" id="sync-gdrive-btn">Save to Google Drive</button>
            <button type="button" class="btn btn-sm" id="export-csv-btn">.CSV</button>
            <button type="button" class="btn btn-sm" id="export-json-btn">.JSON</button>
            <button type="button" class="btn btn-sm btn-ghost" id="export-log-btn">.LOG</button>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Completed &amp; Archived Ledger</h2>
            <span class="fine mono">${n.length} completed</span>
          </div>
          <p class="card-desc">Every completed item for your account with exact completion timestamp, stream, and 1-click restore.</p>

          <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
            <input type="search" id="hist-search" style="flex:1;min-width:150px;" placeholder="Search account completions…" value="${p(e.historySearch)}" />
            <button type="button" class="btn btn-sm ${e.historyMode==="all"?"btn-primary":""}" data-hist-mode="all">All</button>
            <button type="button" class="btn btn-sm ${e.historyMode==="completed"?"btn-primary":""}" data-hist-mode="completed">Completed</button>
            <button type="button" class="btn btn-sm ${e.historyMode==="deleted"?"btn-primary":""}" data-hist-mode="deleted">Archived</button>
          </div>

          ${o.length===0&&i.length===0?'<div class="empty-box">No completion or archive records match this filter yet.</div>':`
                <div>
                  ${o.map(l=>{const u=G(l.text),d=B(l.completedAtMs);return`
                        <div class="list-row">
                          <div>
                            <div style="font-size:13.5px;font-weight:500;">${p(u.cleanText)}</div>
                            <div class="fine mono" style="color:var(--ok);">Completed ${p(d||l.dateKey)} · ${p(l.streamName||"Stream")}${l.actor?` · ${p(l.actor)}`:""}</div>
                          </div>
                          <button type="button" class="btn btn-sm" data-reopen-task="${p(l.taskId)}" data-reopen-stream="${p(l.streamId)}">Reopen</button>
                        </div>`}).join("")}
                  ${i.map(l=>{const u=G(l.taskText),d=B(l.createdAtMs);return`
                        <div class="list-row">
                          <div>
                            <div style="font-size:13.5px;font-weight:500;">${p(u.cleanText)}</div>
                            <div class="fine mono">Archived ${p(d)}${l.streamName?` · ${p(l.streamName)}`:""}</div>
                          </div>
                          <button type="button" class="btn btn-sm btn-primary" data-restore-log="${p(l.logId)}">Restore</button>
                        </div>`}).join("")}
                </div>`}
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Account Audit Logs (${c.length})</h2>
            <span class="fine mono">Real-time</span>
          </div>
          <p class="card-desc">Chronological cloud audit log across all streams, Gmail Tasker dispatches, and paired devices.</p>

          <div class="pill-group" style="margin-bottom:12px;">
            <button type="button" class="filter-pill ${e.logCategoryFilter==="all"?"active":""}" data-log-cat="all">All</button>
            <button type="button" class="filter-pill ${e.logCategoryFilter==="completed"?"active":""}" data-log-cat="completed">Completions</button>
            <button type="button" class="filter-pill ${e.logCategoryFilter==="wa"?"active":""}" data-log-cat="wa">WhatsApp</button>
            <button type="button" class="filter-pill ${e.logCategoryFilter==="tasks"?"active":""}" data-log-cat="tasks">Tasks &amp; Tasker</button>
          </div>

          <div class="log-console">
            ${c.length===0?'<div style="padding:28px;text-align:center;color:#7c89a1;font-size:12.5px;">No account log events matching filter.</div>':c.map(l=>{const u=B(l.createdAtMs);return`
                        <div class="log-entry">
                          <div class="log-entry-head">
                            <span style="color:#00d4b8;font-weight:600;">${p(l.event)}${l.streamName?` · ${p(l.streamName)}`:""}</span>
                            <span>${p(l.actor||l.deviceName||"")} · ${p(u)}</span>
                          </div>
                          <div>${p(l.message)}</div>
                        </div>`}).join("")}
          </div>
        </div>
      </div>
    </div>
  `}function ea(){return`
    <div class="desk-wrap wide">
      <div class="grid-2">
        <div class="card">
          <h2 class="card-title">Streams</h2>
          <p class="card-desc">Organize personal, executive, or operations notice boards under your account.</p>
          <form id="create-stream-form" class="form-stack" style="margin-bottom:18px;">
            <div>
              <label class="field-label">Stream Name</label>
              <input style="width:100%;" name="streamName" placeholder="e.g. Executive Desk / Operations" required />
            </div>
            <div style="display:grid;grid-template-columns:1fr 78px;gap:10px;">
              <div>
                <label class="field-label">Description</label>
                <input style="width:100%;" name="streamDesc" placeholder="Optional note" />
              </div>
              <div>
                <label class="field-label">Accent</label>
                <input style="width:100%;height:38px;padding:3px;" type="color" name="streamColor" value="#5746e3" />
              </div>
            </div>
            <button type="submit" class="btn btn-primary">Create Stream</button>
          </form>

          ${e.streams.map(t=>`
              <div class="list-row">
                <div style="display:flex;align-items:center;gap:9px;">
                  <span class="stream-dot" style="background:${p(t.color||"#5746e3")};"></span>
                  <div>
                    <div style="font-size:13.5px;font-weight:600;">${p(t.name)}</div>
                    <div class="fine">${(t.allowedNumberIds||[]).length} authorized number(s)</div>
                  </div>
                </div>
                ${e.streams.length>1?`<button type="button" class="btn btn-sm btn-danger" data-del-stream="${p(t.streamId)}">Delete</button>`:""}
              </div>`).join("")}
        </div>

        <div class="card">
          <h2 class="card-title">Authorized WhatsApp Numbers</h2>
          <p class="card-desc">Only your self-chat and numbers listed here can route tasks into your streams.</p>
          <form id="add-number-form" class="form-stack" style="margin-bottom:18px;">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div>
                <label class="field-label">Phone Number</label>
                <input class="mono" style="width:100%;" name="phoneInput" placeholder="+2782..." required />
              </div>
              <div>
                <label class="field-label">Contact Label</label>
                <input style="width:100%;" name="labelInput" placeholder="Name or Role" required />
              </div>
            </div>
            <div>
              <label class="field-label">Primary Stream</label>
              <select style="width:100%;" name="primaryStreamSelect">
                ${e.streams.map(t=>`<option value="${p(t.streamId)}">${p(t.name)}</option>`).join("")}
              </select>
            </div>
            <button type="submit" class="btn btn-primary">Authorize Number</button>
          </form>

          ${e.numbers.length===0?'<div class="empty-box">No external numbers added yet. Your linked WhatsApp self-chat works automatically.</div>':e.numbers.map(t=>{var n;const a=((n=e.streams.find(s=>s.streamId===t.primaryStreamId))==null?void 0:n.name)||t.primaryStreamId;return`
                      <div class="list-row">
                        <div>
                          <div class="mono" style="font-size:13.5px;font-weight:600;">${p(t.phoneE164)}</div>
                          <div class="fine">${p(t.label)} → ${p(a)}</div>
                        </div>
                        <button type="button" class="btn btn-sm btn-danger" data-del-number="${p(t.numberId)}">Remove</button>
                      </div>`}).join("")}
        </div>
      </div>
    </div>
  `}function ta(){const t=[{slug:"01-noted",title:"NOTED",sub:"Pinned to Overlay"},{slug:"02-reminder",title:"REMINDER",sub:"Check Your List"},{slug:"03-urgent",title:"URGENT",sub:"High Priority"},{slug:"04-done",title:"DONE",sub:"Task Completed"},{slug:"05-followup",title:"FOLLOW UP",sub:"Action Required"},{slug:"06-scheduled",title:"SCHEDULED",sub:"Locked on Board"},{slug:"07-context",title:"IN CONTEXT",sub:"Quoted Capture"},{slug:"08-selfsync",title:"LIVE SYNC",sub:"www.ionity.co.za"}];return`
    <div class="desk-wrap wide">
      <div class="card">
        <div style="display:grid;grid-template-columns:1.35fr 0.65fr;gap:18px;align-items:center;">
          <div>
            <h2 class="card-title" style="font-size:18px;">Official Visual Card &amp; WhatsApp Sticker Pack</h2>
            <p class="card-desc" style="margin-top:6px;">8 die-cut 512×512 transparent WhatsApp WebP &amp; PNG status stickers plus high-resolution reminder artwork.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <a href="/stickers/IonityNotify-StickerPack.zip" download="IonityNotify-StickerPack.zip" class="btn btn-primary">${E.download} <span>Full Pack (.ZIP)</span></a>
              <a href="/stickers/IonityNotify-Neon.wastickers" download="IonityNotify-Neon.wastickers" class="btn">Mobile Pack (.wastickers)</a>
              <a href="/stickers/ionity-notify-sticker-sheet.png" download="ionity-notify-sticker-sheet.png" class="btn btn-ghost">Collector Sheet (.PNG)</a>
            </div>
          </div>
          <div style="display:flex;gap:10px;justify-content:flex-end;align-items:center;flex-wrap:wrap;">
            <img src="/stickers/ionity-notify-neon-hero.jpg" alt="Ionity Notify Hero" style="width:168px;height:96px;object-fit:cover;border-radius:12px;border:1px solid var(--p-hair2);" />
            <img src="/stickers/ionity-notify-reminder-banner.jpg" alt="Reminder Card" style="width:96px;height:96px;object-fit:cover;border-radius:12px;border:1px solid var(--p-hair2);" />
          </div>
        </div>
      </div>

      <div class="sticker-grid">
        ${t.map(a=>`
          <div class="sticker-tile">
            <img src="/stickers/${a.slug}.png" alt="${p(a.title)}" style="width:144px;height:144px;object-fit:contain;margin:0 auto 10px;display:block;" />
            <div style="font-weight:600;font-size:13.5px;color:#f1f5f9;">${p(a.title)}</div>
            <div style="font-size:11.5px;color:#8b93a4;margin-bottom:10px;">${p(a.sub)}</div>
            <div style="display:flex;gap:6px;justify-content:center;">
              <a href="/stickers/${a.slug}.webp" download="${a.slug}.webp" class="btn btn-sm" style="background:#161b29;color:#7b6ef0;border-color:#262e45;">WebP</a>
              <a href="/stickers/${a.slug}.png" download="${a.slug}.png" class="btn btn-sm" style="background:#161b29;color:#e2e8f0;border-color:#262e45;">PNG</a>
            </div>
          </div>`).join("")}
      </div>
    </div>
  `}function aa(){return`
    <div class="desk-wrap wide">
      <div class="grid-2">
        <div class="card">
          <h2 class="card-title">Ionity Notify for Windows (v3.0.1 Executive)</h2>
          <p class="card-desc">Official Ionity-branded Setup Wizard with contained local AppData storage (zero unprompted drive/folder writes), Desktop &amp; Start Menu shortcuts, Glass Overlay, WhatsApp Bridge, and built-in Gmail OAuth 2.0 Tasker Dispatcher.</p>

          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
            <a href="/downloads/IonityNotify-Setup.exe" download="IonityNotify-Setup.exe" class="btn btn-primary">${E.download} <span>Download Ionity Installer (.EXE)</span></a>
            <button type="button" class="btn btn-secondary" data-one-click-connect="1">1-Click Connect Installed App</button>
            <a href="/downloads/IonityNotify.exe" download="IonityNotify.exe" class="btn btn-ghost">Portable .EXE</a>
          </div>

          ${e.latestGeneratedCode?`<div class="list-row" style="margin-bottom:16px;">
                  <div>
                    <div class="fine">Manual Pairing Code (valid 15 min)</div>
                    <div class="mono" style="font-size:20px;font-weight:700;letter-spacing:0.14em;color:var(--ionity-purple);">${p(e.latestGeneratedCode.code)}</div>
                  </div>
                </div>`:""}

          <label class="field-label" style="margin-top:8px;">WhatsApp &amp; Tasker Workflow</label>
          <div class="code-snippet">• Send task  or  - Send task   → Adds to Today + reacts in chat
Quote message + reply NOTED   → Captures quoted message in context
Click ✉ Tasker on Overlay     → Pick contacts + template → Send via Gmail
reminders? / done 1           → Query or complete from your phone</div>
        </div>

        <div class="card">
          <h2 class="card-title">Connected Workstations (${e.devices.length})</h2>
          <p class="card-desc">Active Windows PCs linked to your Ionity Notify account.</p>
          ${e.devices.length===0?'<div class="empty-box">No desktop overlays connected yet. Run <code>IonityNotify-Setup.exe</code> and click <strong>1-Click Connect</strong>.</div>':e.devices.map(t=>{var n;const a=((n=e.streams.find(s=>s.streamId===t.primaryStreamId))==null?void 0:n.name)||t.primaryStreamId;return`
                      <div class="list-row">
                        <div>
                          <div style="font-size:13.5px;font-weight:600;">
                            ${t.whatsappConnected?'<span class="status-dot-live" title="WhatsApp Bridge Live"></span>':""}
                            ${p(t.deviceName)}
                          </div>
                          <div class="fine">
                            <span class="mono">${p(t.phoneE164)}</span> · ${p(a)}
                          </div>
                        </div>
                        <button type="button" class="btn btn-sm btn-danger" data-revoke-device="${p(t.deviceUid)}">Disconnect</button>
                      </div>`}).join("")}
        </div>
      </div>
    </div>
  `}function na(){var n,s,o;const t=(n=e.accountMeta)==null?void 0:n.termsAcceptance,a=t!=null&&t.acceptedAtMs?`Accepted ${B(t.acceptedAtMs)} (${t.termsVersion||"v3.0"})`:"Active via Authenticated SSO";return`
    <div class="desk-wrap wide">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Account Data, Terms &amp; POPIA Privacy Control</h2>
            <p class="card-desc" style="margin-bottom:0;">Account: <strong>${p(((s=e.user)==null?void 0:s.email)||"")}</strong> · UID: <span class="mono">${p(((o=e.user)==null?void 0:o.uid)||"")}</span></p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-primary" id="acc-save-local-btn">Save Account Archive to Local Folder</button>
            <button type="button" class="btn btn-sm" id="acc-export-json-btn">Download .JSON Archive</button>
            <button type="button" class="btn btn-sm" id="acc-export-csv-btn">Download .CSV Ledger</button>
          </div>
        </div>

        <div class="kpi-strip" style="margin-top:16px;margin-bottom:0;">
          <div class="kpi-tile"><small>Streams</small><b>${e.streams.length}</b></div>
          <div class="kpi-tile"><small>Completed Items</small><b>${e.completedLedger.length}</b></div>
          <div class="kpi-tile"><small>Contacts</small><b>${e.contacts.length}</b></div>
          <div class="kpi-tile"><small>Account Cloud Logs</small><b>${e.accountLogs.length}</b></div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Terms &amp; Conditions (v3.0)</h2>
            <button type="button" class="btn btn-sm btn-ghost" id="dl-terms-txt-btn">Save Terms (.TXT)</button>
          </div>
          <p class="card-desc">Status: <strong style="color:var(--ok);">${p(a)}</strong></p>

          <div class="terms-box">
            <h4>1. Authorized Use &amp; Software License</h4>
            <p>Access is restricted to verified <code>@ionity.co.za</code>, <code>@ionity.digital</code>, and <code>@ionity.today</code> accounts. Ionity (Pty) Ltd grants a non-exclusive license to install and run <code>IonityNotify-Setup.exe</code> / <code>IonityNotify.exe</code>.</p>
            <h4>2. WhatsApp Capture &amp; Gmail OAuth 2.0 Tasker</h4>
            <p>Only explicit bullets (<code>•</code>, <code>-</code>, <code>*</code>) and contextual <code>NOTED</code> replies are captured. Gmail OAuth 2.0 is used strictly when you import contacts or dispatch templated reminder emails.</p>
            <h4>3. Per-Account Audit &amp; Completion Timestamps</h4>
            <p>Task creations, completions (with exact timestamp and actor), and Tasker dispatches are stored in your isolated account ledger and remain exportable locally at any time.</p>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
            <button type="button" class="btn btn-sm btn-primary" id="confirm-terms-btn">Confirm Acceptance Timestamp</button>
            <a href="/terms" target="_blank" rel="noopener" class="btn btn-sm">Full Terms Page ↗</a>
            <a href="/privacy" target="_blank" rel="noopener" class="btn btn-sm">Privacy Policy ↗</a>
          </div>
        </div>

        <div class="card danger-zone">
          <h2 class="card-title">Data Removal &amp; Right to Erasure (POPIA)</h2>
          <p class="card-desc">Submit an audited removal request ticket or execute an immediate self-service purge of your account data.</p>

          <form id="removal-req-form" class="form-stack" style="margin-bottom:16px;">
            <div>
              <label class="field-label">Removal Scope</label>
              <select name="scope" style="width:100%;">
                <option value="full_account">Full Account (Streams, Tasks, Logs, Contacts &amp; Devices)</option>
                <option value="logs_and_history">Account Audit &amp; Completion Logs Only</option>
                <option value="devices_and_numbers">Paired Workstations &amp; Authorized Numbers</option>
              </select>
            </div>
            <div>
              <label class="field-label">Notes / Reason (Optional)</label>
              <input name="reason" style="width:100%;" placeholder="Optional reference note…" />
            </div>
            <button type="submit" class="btn btn-secondary">Submit Formal Data Removal Request</button>
          </form>

          <div style="border-top:1px solid var(--p-hair2);padding-top:14px;display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-danger" id="purge-logs-btn">Purge Account Logs Now</button>
            <button type="button" class="btn btn-sm btn-danger" id="purge-all-btn">Delete All My Account Data Now</button>
          </div>

          ${e.removalRequests.length>0?`<div style="margin-top:16px;">
                  <label class="field-label">Your Removal Requests &amp; Receipts</label>
                  ${e.removalRequests.map(i=>`
                    <div class="list-row">
                      <div>
                        <div class="mono" style="font-size:12.5px;font-weight:600;">${p(i.requestId)} · ${p(i.scope)}</div>
                        <div class="fine mono">${p(B(i.createdAtMs))} · Status: <strong>${p(i.status)}</strong></div>
                      </div>
                    </div>`).join("")}
                </div>`:""}
        </div>
      </div>
    </div>
  `}function sa(){return`
    <footer class="stage-foot">
      <span>© 2018–2026 Antwerp Designs | Ionity (Pty) Ltd — Centurion, South Africa</span>
      <div class="stage-foot-links">
        <a href="https://www.ionity.co.za" target="_blank" rel="noopener">www.ionity.co.za</a>
        <a href="/terms" target="_blank" rel="noopener">Terms &amp; Conditions</a>
        <a href="/privacy" target="_blank" rel="noopener">Privacy</a>
        <a href="/data-deletion" target="_blank" rel="noopener">Data Removal</a>
      </div>
    </footer>
  `}function v(){ht(),ge();const t=e.themeMode==="dark";if(!e.authReady){le.innerHTML=`
      <section class="gate" style="display:grid;place-items:center;">
        <div style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;">
          <img class="wordmark wm-light" src="/brand/ionity-wordmark-blue.png" alt="IONITY" height="26" />
          <img class="wordmark wm-dark" src="/brand/ionity-wordmark-white.png" alt="IONITY" height="26" />
          <span class="fine">Loading Ionity Notify…</span>
        </div>
      </section>
    `;return}if(!e.user){Vt();return}const a=e.tasks.filter(o=>!o.done).length,n=(e.user.displayName||e.user.email||"I").charAt(0).toUpperCase(),s=e.user.displayName||e.user.email;le.innerHTML=`
    <div class="app ${e.activeTab==="home"?"mode-home":""}">
      <header class="topbar">
        <button class="icon-btn only-mobile" id="btn-rail-toggle" type="button" aria-label="Streams and tools">${E.menu}</button>

        <a class="lockup" id="home-logo-btn" href="#overview" aria-label="IONITY Notify — Overview">
          <img class="wordmark wm-light" src="/brand/ionity-wordmark-blue.png" alt="IONITY" height="20" />
          <img class="wordmark wm-dark" src="/brand/ionity-wordmark-white.png" alt="IONITY" height="20" />
          <span class="lockup-sub"><b>Notify</b> · <i>Tasker</i></span>
        </a>

        <span class="pill" title="Cloudflare D1 Account-Scoped Sync">LIVE</span>

        <nav class="modes" aria-label="Workspace">
          <button type="button" data-tab="home" class="m-home ${e.activeTab==="home"?"active":""}" title="Overview Hub">${E.home}</button>
          <button type="button" data-tab="board" class="${e.activeTab==="board"?"active":""}">
            <span>Notice Desk</span>
            ${a>0?`<span class="mode-badge">${a}</span>`:""}
          </button>
          <button type="button" data-tab="tasker" class="${e.activeTab==="tasker"?"active":""}">
            <span>Gmail Tasker</span>
          </button>
          <button type="button" data-tab="history" class="${e.activeTab==="history"?"active":""}">Account Logs</button>
          <button type="button" data-tab="numbers" class="${e.activeTab==="numbers"?"active":""}">Streams &amp; Numbers</button>
          <button type="button" data-tab="desktop" class="${e.activeTab==="desktop"?"active":""}">Installer &amp; App</button>
          <button type="button" data-tab="account" class="${e.activeTab==="account"?"active":""}">Account &amp; Legal</button>
        </nav>

        <div class="spacer"></div>

        <button type="button" class="btn btn-sm btn-primary" data-one-click-connect="1" title="Link Windows Desktop Overlay">Connect PC</button>
        <button type="button" id="theme-btn" class="icon-btn" title="Light / dark">${t?E.sun:E.moon}</button>

        <div class="user">
          ${e.user.photoURL?`<img class="user-photo" src="${p(e.user.photoURL)}" alt="" referrerpolicy="no-referrer" />`:`<span class="user-fallback">${p(n)}</span>`}
          <span class="user-name" title="${p(e.user.email)}">${p(s)}</span>
          <button type="button" id="logout-btn" class="btn btn-ghost btn-sm">Sign out</button>
        </div>
      </header>

      <aside class="cases ${e.mobileRailOpen?"open":""}" id="streams-rail">
        <div class="cases-head">
          <h2>Streams</h2>
          <button type="button" class="btn btn-primary btn-sm" id="rail-new-stream-btn">+ New</button>
        </div>

        <ul class="case-list" aria-label="Your streams">
          ${e.streams.map(o=>{const i=o.streamId===e.selectedStreamId;return`
                <li>
                  <button type="button" class="${i?"active":""}" data-select-stream="${p(o.streamId)}">
                    <span class="stream-dot" style="background:${p(o.color||"#5746e3")}"></span>
                    <span class="t">${p(o.name)}</span>
                    ${i&&a>0?`<span class="mode-badge">${a}</span>`:""}
                  </button>
                </li>`}).join("")}
        </ul>

        <div class="rail-section-lbl">Tools</div>
        <div class="rail-tools">
          <button type="button" class="rail-tool" data-tab="tasker">${E.mail} <span>Gmail Tasker &amp; Contacts</span></button>
          <button type="button" class="rail-tool" data-one-click-connect="1">${E.bolt} <span>1-Click Connect PC</span></button>
          <a href="/downloads/IonityNotify-Setup.exe" download="IonityNotify-Setup.exe" class="rail-tool">${E.desktop} <span>Download Ionity Installer</span></a>
          <button type="button" class="rail-tool" id="rail-folder-btn">${E.folder} <span>Save Account Logs Locally</span></button>
          <button type="button" class="rail-tool" id="rail-drive-btn">${E.cloud} <span>Save Logs to Google Drive</span></button>
          <button type="button" class="rail-tool" data-tab="stickers">${E.spark} <span>Sticker &amp; Visual Pack</span></button>
          <button type="button" class="rail-tool" data-tab="account">${E.shield} <span>Terms &amp; Data Removal</span></button>
        </div>

        <p class="fine side-fine">Ionity Notify v3.0.1 · Contained Storage</p>
      </aside>

      <main class="stage" id="stage">
        ${e.activeTab==="home"?Yt():""}
        ${e.activeTab==="board"?Zt():""}
        ${e.activeTab==="tasker"?Xt():""}
        ${e.activeTab==="history"?Qt():""}
        ${e.activeTab==="numbers"?ea():""}
        ${e.activeTab==="stickers"?ta():""}
        ${e.activeTab==="desktop"?aa():""}
        ${e.activeTab==="account"?na():""}
        ${sa()}
      </main>
    </div>
  `,e.activeTab==="home"&&(Y=qe(document.getElementById("field"))),oa(),de()}function oa(){var c,m,l,u,d,g,S,f,h,C,x,T,k,M,P,L,N,A,w,U,_,j,q,W,z,J,fe,ve,ke,we,xe,Te,Se,$e,Ie;(c=document.getElementById("theme-btn"))==null||c.addEventListener("click",We),(m=document.getElementById("logout-btn"))==null||m.addEventListener("click",()=>me()),(l=document.getElementById("btn-rail-toggle"))==null||l.addEventListener("click",()=>{var r;e.mobileRailOpen=!e.mobileRailOpen,(r=document.getElementById("streams-rail"))==null||r.classList.toggle("open",e.mobileRailOpen)}),(u=document.getElementById("home-logo-btn"))==null||u.addEventListener("click",r=>{r.preventDefault(),e.activeTab=e.activeTab==="home"?"board":"home",e.mobileRailOpen=!1,v()}),(d=document.getElementById("rail-new-stream-btn"))==null||d.addEventListener("click",()=>{var r;e.activeTab="numbers",e.mobileRailOpen=!1,v(),(r=document.querySelector('input[name="streamName"]'))==null||r.focus()}),document.querySelectorAll("[data-select-stream]").forEach(r=>{r.addEventListener("click",()=>{e.selectedStreamId=r.getAttribute("data-select-stream"),localStorage.setItem("ionity_notify_stream",e.selectedStreamId),e.mobileRailOpen=!1,e.taskerInitializedSelection=!1,e.activeTab==="home"&&(e.activeTab="board"),Ke(!0)})}),document.querySelectorAll("[data-tab]").forEach(r=>{r.addEventListener("click",()=>{e.activeTab=r.getAttribute("data-tab")||"board",e.mobileRailOpen=!1,v()})}),document.querySelectorAll("[data-tasker-single]").forEach(r=>{r.addEventListener("click",()=>{const $=r.getAttribute("data-tasker-single");e.selectedTaskIds.clear(),$&&e.selectedTaskIds.add($),e.taskerGroupingMode="chosen",e.activeTab="tasker",v()})}),(g=document.getElementById("btn-connect-gmail"))==null||g.addEventListener("click",xt),(S=document.getElementById("btn-disconnect-gmail"))==null||S.addEventListener("click",Tt),(f=document.getElementById("btn-import-gcontacts"))==null||f.addEventListener("click",$t),(h=document.getElementById("btn-toggle-new-tpl"))==null||h.addEventListener("click",()=>{e.showNewTemplateForm=!e.showNewTemplateForm,v()}),(C=document.getElementById("new-template-form"))==null||C.addEventListener("submit",r=>{r.preventDefault(),Et(r.currentTarget)}),(x=document.getElementById("add-contact-form"))==null||x.addEventListener("submit",r=>{r.preventDefault(),It(r.currentTarget)}),document.querySelectorAll("[data-cgroup]").forEach(r=>{r.addEventListener("click",()=>{e.contactGroupFilter=r.getAttribute("data-cgroup")||"ALL",v()})});const t=document.getElementById("contact-search");t==null||t.addEventListener("input",r=>{e.contactSearch=r.target.value;const $=r.target.selectionStart||0;v();const O=document.getElementById("contact-search");O&&(O.focus(),O.setSelectionRange($,$))}),(T=document.getElementById("btn-select-visible-contacts"))==null||T.addEventListener("click",()=>{document.querySelectorAll("[data-pick-contact]").forEach(r=>{e.selectedContactIds.add(r.getAttribute("data-pick-contact"))}),v()}),(k=document.getElementById("btn-clear-contacts"))==null||k.addEventListener("click",()=>{e.selectedContactIds.clear(),v()}),document.querySelectorAll("[data-pick-contact]").forEach(r=>{r.addEventListener("change",()=>{const $=r.getAttribute("data-pick-contact");r.checked?e.selectedContactIds.add($):e.selectedContactIds.delete($),v()})}),document.querySelectorAll("[data-del-contact]").forEach(r=>{r.addEventListener("click",$=>{$.preventDefault(),$.stopPropagation(),At(r.getAttribute("data-del-contact"))})}),document.querySelectorAll("[data-qpick]").forEach(r=>{r.addEventListener("click",()=>{const $=r.getAttribute("data-qpick");e.selectedTaskIds.clear();const O=R();for(const H of e.tasks){if(H.done)continue;const Qe=G(H.text);($==="all_open"||$==="today"&&(H.dateKey||O)===O||Qe.labelKey===$)&&e.selectedTaskIds.add(H.taskId)}v()})}),document.querySelectorAll("[data-gmode]").forEach(r=>{r.addEventListener("click",()=>{e.taskerGroupingMode=r.getAttribute("data-gmode")||"chosen",v()})}),document.querySelectorAll("[data-pick-task]").forEach(r=>{r.addEventListener("change",()=>{const $=r.getAttribute("data-pick-task");r.checked?e.selectedTaskIds.add($):e.selectedTaskIds.delete($),v()})}),document.querySelectorAll("[data-tpl-pick]").forEach(r=>{r.addEventListener("click",()=>{e.taskerTemplateKey=r.getAttribute("data-tpl-pick")||"task_assignment",e.taskerCustomSubject="",v()})}),document.querySelectorAll("[data-del-tpl]").forEach(r=>{r.addEventListener("click",$=>{$.preventDefault(),$.stopPropagation(),Ct(r.getAttribute("data-del-tpl"))})});const a=document.getElementById("tasker-subj-input");a==null||a.addEventListener("input",r=>{e.taskerCustomSubject=r.target.value;const $=r.target.selectionStart||0;v();const O=document.getElementById("tasker-subj-input");O&&(O.focus(),O.setSelectionRange($,$))});const n=document.getElementById("tasker-note-input");n==null||n.addEventListener("input",r=>{e.taskerNote=r.target.value;const $=r.target.selectionStart||0;v();const O=document.getElementById("tasker-note-input");O&&(O.focus(),O.setSelectionRange($,$))}),(M=document.getElementById("tasker-due-input"))==null||M.addEventListener("change",r=>{e.taskerDueDate=r.target.value,v()}),(P=document.getElementById("tasker-cc-self"))==null||P.addEventListener("change",r=>{e.taskerCcSelf=r.target.checked}),(L=document.getElementById("btn-send-tasker"))==null||L.addEventListener("click",Ot);const s=document.getElementById("add-task-form");s==null||s.addEventListener("submit",r=>{r.preventDefault(),Mt(r.currentTarget)});const o=document.getElementById("composer-input");o==null||o.addEventListener("keydown",r=>{r.key==="Enter"&&!r.shiftKey&&(r.preventDefault(),s==null||s.requestSubmit())}),o==null||o.addEventListener("input",()=>{o.style.height="auto",o.style.height=Math.min(160,o.scrollHeight)+"px"}),document.querySelectorAll("[data-filter]").forEach(r=>{r.addEventListener("click",()=>{e.taskFilter=r.getAttribute("data-filter")||"open",v()})}),document.querySelectorAll("[data-label-filter]").forEach(r=>{r.addEventListener("click",()=>{e.labelFilter=r.getAttribute("data-label-filter")||"ALL",v()})}),document.querySelectorAll("[data-toggle-task]").forEach(r=>{r.addEventListener("change",()=>Me(r.getAttribute("data-toggle-task"),r.checked))}),document.querySelectorAll("[data-cycle-label]").forEach(r=>{r.addEventListener("click",()=>Rt(r.getAttribute("data-cycle-label")))}),document.querySelectorAll("[data-delete-task]").forEach(r=>{r.addEventListener("click",()=>Gt(r.getAttribute("data-delete-task")))}),document.querySelectorAll("[data-clear-date]").forEach(r=>{r.addEventListener("click",()=>Bt(r.getAttribute("data-clear-date")))}),(N=document.getElementById("create-stream-form"))==null||N.addEventListener("submit",r=>{r.preventDefault(),Dt(r.currentTarget)}),document.querySelectorAll("[data-del-stream]").forEach(r=>{r.addEventListener("click",()=>Pt(r.getAttribute("data-del-stream")))}),(A=document.getElementById("add-number-form"))==null||A.addEventListener("submit",r=>{r.preventDefault(),_t(r.currentTarget)}),document.querySelectorAll("[data-del-number]").forEach(r=>{r.addEventListener("click",()=>zt(r.getAttribute("data-del-number")))}),document.querySelectorAll("[data-one-click-connect]").forEach(r=>{r.addEventListener("click",()=>Ft())}),document.querySelectorAll("[data-revoke-device]").forEach(r=>{r.addEventListener("click",()=>qt(r.getAttribute("data-revoke-device")))});const i=document.getElementById("hist-search");i==null||i.addEventListener("input",r=>{e.historySearch=r.target.value;const $=r.target.selectionStart||0;v();const O=document.getElementById("hist-search");O&&(O.focus(),O.setSelectionRange($,$))}),document.querySelectorAll("[data-hist-mode]").forEach(r=>{r.addEventListener("click",()=>{e.historyMode=r.getAttribute("data-hist-mode")||"all",v()})}),document.querySelectorAll("[data-log-cat]").forEach(r=>{r.addEventListener("click",()=>{e.logCategoryFilter=r.getAttribute("data-log-cat")||"all",v()})}),document.querySelectorAll("[data-reopen-task]").forEach(r=>{r.addEventListener("click",()=>Me(r.getAttribute("data-reopen-task"),!1,r.getAttribute("data-reopen-stream")||""))}),document.querySelectorAll("[data-restore-log]").forEach(r=>{r.addEventListener("click",()=>Ut(r.getAttribute("data-restore-log")))}),(w=document.getElementById("export-csv-btn"))==null||w.addEventListener("click",pe),(U=document.getElementById("acc-export-csv-btn"))==null||U.addEventListener("click",pe),(_=document.getElementById("export-json-btn"))==null||_.addEventListener("click",Re),(j=document.getElementById("acc-export-json-btn"))==null||j.addEventListener("click",Re),(q=document.getElementById("export-log-btn"))==null||q.addEventListener("click",Ze),(W=document.getElementById("sync-gdrive-btn"))==null||W.addEventListener("click",Ge),(z=document.getElementById("rail-drive-btn"))==null||z.addEventListener("click",Ge),(J=document.getElementById("choose-local-dir-btn"))==null||J.addEventListener("click",V),(fe=document.getElementById("desk-save-local-btn"))==null||fe.addEventListener("click",V),(ve=document.getElementById("hub-local-btn"))==null||ve.addEventListener("click",V),(ke=document.getElementById("acc-save-local-btn"))==null||ke.addEventListener("click",V),(we=document.getElementById("rail-folder-btn"))==null||we.addEventListener("click",V),(xe=document.getElementById("dl-terms-txt-btn"))==null||xe.addEventListener("click",()=>Z("IonityNotify-Terms-and-Conditions-v3.0.txt",gt,"text/plain;charset=utf-8")),(Te=document.getElementById("confirm-terms-btn"))==null||Te.addEventListener("click",Wt),(Se=document.getElementById("removal-req-form"))==null||Se.addEventListener("submit",r=>{r.preventDefault(),Ht(r.currentTarget)}),($e=document.getElementById("purge-logs-btn"))==null||$e.addEventListener("click",Kt),(Ie=document.getElementById("purge-all-btn"))==null||Ie.addEventListener("click",Jt)}v();
