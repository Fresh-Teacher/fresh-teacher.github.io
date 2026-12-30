/** Owner-facing playback report. Deliberately excludes signed addresses, tokens, keys,
 * cookies, query strings, response bodies, and free-form browser error messages. */
export type StreamDiagnostic={recordId?:string;providerOrigin?:string;linkField?:string;format?:string;providerStatus?:number|string;keyEnvironment?:string;expiresAt?:string};
export const declaredFormat=(value:unknown)=>{
 const v=typeof value==="string"?value.toLowerCase():"";
 if(/mpegurl|\bm3u8\b|\bhls\b/.test(v))return "HLS";
 if(/matroska|\bmkv\b/.test(v))return "MKV / Matroska";
 if(/\bmp4\b|\bm4v\b/.test(v))return "MP4";
 if(/\bwebm\b/.test(v))return "WebM";
 if(/\bmov\b|quicktime/.test(v))return "QuickTime";
 if(/\bmpegts\b|mp2t/.test(v))return "MPEG-TS";
 return "Not declared";
};
export function mediaErrorHint(message:unknown){
 const m=typeof message==="string"?message:"";
 for(const code of ["DEMUXER_ERROR_COULD_NOT_OPEN","DEMUXER_ERROR_NO_SUPPORTED_STREAMS","PIPELINE_ERROR_DECODE","PIPELINE_ERROR_NETWORK","DECODER_ERROR_NOT_SUPPORTED","MEDIA_ERR_SRC_NOT_SUPPORTED","MEDIA_ERR_DECODE"])if(m.includes(code))return code;
 return "Not reported";
}
export function safeOrigin(value:unknown){
 try{const u=new URL(String(value||""));return /^https?:$/.test(u.protocol)?u.origin:"Not reported"}catch{return "Not reported"}
}
export function sourceDetails(value:unknown,hls:boolean){
 try{
  const u=new URL(String(value||""));
  if(u.protocol!=="https:")return {delivery:"Local or other source",host:"Not reported",extension:"Unknown",player:hls?"HLS":"Native video"};
  const proxy=u.hostname==="api.reelplexi.com"&&/^\/v1\/stream\/proxy(?:\/|$)/i.test(u.pathname);
  const isProvider=/(^|\.)reelplexi\.com$/i.test(u.hostname);
  const ext=/\.(mp4|m4v|mkv|webm|m3u8|mov|ts)(?:$)/i.exec(u.pathname)?.[1]?.toLowerCase()||"Unknown";
  return {delivery:proxy?"Reelplexi signed proxy":isProvider?"Reelplexi-hosted source":"Other CDN / media host",host:u.hostname.slice(0,160),extension:ext,player:hls||ext==="m3u8"?"HLS":"Native video"};
 }catch{return {delivery:"No stream returned",host:"Not reported",extension:"Unknown",player:"None"}}
}
export function buildPlaybackReport(input:{app:string;mode:string;url?:string|undefined;hls?:boolean|undefined;recordId?:string|undefined;diagnostic?:StreamDiagnostic|undefined;result:string;mediaCode?:number|undefined;mediaHint?:string|undefined;pageOrigin?:string|undefined;apiStatus?:number|null|undefined;probe?:string|undefined;rangeProbe?:string|undefined;startup?:string|undefined}){
 const d=input.diagnostic||{},s=sourceDetails(input.url,!!input.hls);
 const id=d.recordId||input.recordId||"";
 const field=["stream_url","streamUrl","url","original file field from stream response","Unknown"].includes(d.linkField||"")?d.linkField:"Unknown";
 const format=["HLS","MKV / Matroska","MP4","WebM","QuickTime","MPEG-TS","Not declared"].includes(d.format||"")?d.format:"Not declared";
 const providerStatus=typeof d.providerStatus==="number"&&Number.isInteger(d.providerStatus)?String(d.providerStatus):d.providerStatus==="accepted"?"Accepted":"Not reported";
 return [
  input.app+" — playback diagnostic",
  "Record: "+(/^[\w/-]{1,120}$/.test(id)?id:"Not reported"),
  "Page: "+safeOrigin(input.pageOrigin),
  "API origin: "+safeOrigin(d.providerOrigin),
  "Mode: "+input.mode,
  "Delivery: "+s.delivery,
  "Media host: "+s.host,
  "Stream field: "+field,
  "Format: "+format+"; extension: "+s.extension,
  "Player engine: "+s.player,
  "Provider response: "+providerStatus,
  "Key environment: "+(d.keyEnvironment==="live"||d.keyEnvironment==="sandbox"?d.keyEnvironment:"Not reported"),
  "Stream expiry: "+(d.expiresAt&&Number.isFinite(Date.parse(d.expiresAt))?new Date(d.expiresAt).toISOString():"Not reported"),
  "Startup: "+(input.startup==="metadata first; manual Play"?"metadata first; manual Play":"Not reported"),
  "Studio HTTP: "+(input.apiStatus||"Not reported"),
  "Result: "+input.result,
  "Media error: "+(input.mediaCode||"None")+(input.mediaCode?" ("+mediaErrorHint(input.mediaHint)+")":""),
  "Header probe: "+(input.probe||"Not run"),
  "Video GET probe: "+(input.rangeProbe||"Not run"),
 ].join("\n");
}

/** Explicit, owner-triggered HEAD request for headers only. Does not download video,
 * attach credentials, override the website origin, or retry restricted connections. */
export async function probeStreamHeaders(address:string):Promise<string>{
 try{const u=new URL(address);if(u.protocol!=="https:"||u.username||u.password)return "No valid HTTPS media address"}catch{return "No valid HTTPS media address"}
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
 try{
  const response=await fetch(address,{method:"HEAD",cache:"no-store",credentials:"omit",mode:"cors",signal:controller.signal});
  const type=headerMediaType(response.headers);
  const range=response.headers.get("accept-ranges")==="bytes"?"Supported":response.headers.get("accept-ranges")==="none"?"None":"Not exposed";
  return "HEAD HTTP "+response.status+"; type: "+type+"; byte ranges: "+range;
 }catch(e){return (e as Error)?.name==="AbortError"?"HEAD timed out":"HEAD not observable (network or CORS restriction)"}finally{clearTimeout(timer)}
}

/** A syntactically valid MIME value or a clear missing/invalid indication.
 * Do not copy raw header parameters, URL values, or arbitrary server text. */
function headerMediaType(headers:Headers){
 const raw=(headers.get("content-type")||"").split(";")[0]!.trim().toLowerCase();
 return !raw?"Absent or not exposed":/^[a-z0-9!#$&^_.+-]{1,40}\/[a-z0-9!#$&^_.+-]{1,72}$/.test(raw)?raw:"Invalid or unrecognized MIME";
}
/** Compare the response for an actual byte-range GET with the HEAD check.
 * Owner-initiated using the already issued signed URL. Request one byte,
 * inspect headers, cancel immediately, never inspect, buffer, save, or proxy the body. */
export async function probeVideoRange(address:string):Promise<string>{
 try{const u=new URL(address);if(u.protocol!=="https:"||u.username||u.password)return "No valid HTTPS media address"}catch{return "No valid HTTPS media address"}
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
 try{
  const response=await fetch(address,{method:"GET",headers:{Range:"bytes=0-0"},cache:"no-store",credentials:"omit",mode:"cors",signal:controller.signal});
  const type=headerMediaType(response.headers);
  const rawRange=(response.headers.get("content-range")||"").trim();
  const range=/^bytes (?:\d+-\d+|\*)\/(?:\d+|\*)$/i.test(rawRange)&&rawRange.length<65?rawRange:"Absent or not exposed";
  const rawLength=(response.headers.get("content-length")||"").trim();
  const length=/^\d{1,18}$/.test(rawLength)?rawLength:"Absent or not exposed";
  // Never read the response body (not even the requested byte). Cancel in case the
  // origin ignores Range and would otherwise begin a full response.
  void response.body?.cancel().catch(()=>{});
  controller.abort();
  return "GET bytes=0-0 HTTP "+response.status+"; type: "+type+"; Content-Range: "+range+"; Content-Length: "+length;
 }catch(e){return (e as Error)?.name==="AbortError"?"GET range timed out":"GET range not observable (network or CORS restriction)"}finally{clearTimeout(timer);controller.abort()}
}
