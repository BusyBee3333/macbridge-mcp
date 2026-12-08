import {z,fs,join,root,safePath,boundedRead,deviceId} from './core.mjs';
import {fileURLToPath} from 'node:url';
export const STUDIO_URI='ui://engage/studio/v1.html';
const projectId=z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,119}$/);
const summarySchema=z.object({id:z.string(),title:z.string(),summary:z.string(),source:z.string(),artifactCount:z.number()});
const outputSchema={device_id:z.string(),generatedAt:z.string(),projects:z.array(summarySchema),selected:z.object({id:z.string(),title:z.string(),summary:z.string(),source:z.string(),files:z.array(z.string()),previewPath:z.string().nullable()}).nullable()};
const docNames=['PROPOSAL.md','SCREENING-ANSWERS.md','QA.md','RESEARCH.md','STATUS.md','README.md'];
async function optional(path,max){try{return (await boundedRead(path,max)).toString('utf8');}catch(e){if(e.code==='ENOENT')return null;throw e;}}
async function summary(id){
 const dir=await safePath(join('upwork-deliverables',id));const entries=await fs.readdir(dir,{withFileTypes:true});
 const files=entries.filter(e=>e.isFile()).map(e=>e.name).sort();
 const raw=await optional(join('upwork-deliverables',id,'brief.json'),64000);let brief={};try{brief=raw?JSON.parse(raw):{};}catch{}
 const title=String(brief.title||brief.jobTitle||id.replace(/[-_]/g,' ')).slice(0,180);
 return {id,title,summary:String(brief.outcome||brief.summary||'Saved application work').slice(0,500),source:String(brief.source||'See research notes for provenance').slice(0,200),artifactCount:files.length,files};
}
export async function studioSnapshot(project){
 let entries=[];try{entries=await fs.readdir(await safePath('upwork-deliverables'),{withFileTypes:true});}catch(e){if(e.code!=='ENOENT')throw e;}
 const projects=[];for(const entry of entries.filter(e=>e.isDirectory()&&projectId.safeParse(e.name).success).sort((a,b)=>a.name.localeCompare(b.name)).slice(0,60)){const {files,...item}=await summary(entry.name);projects.push(item);}
 let selected=null,documents={},html=null;
 if(project){const item=await summary(project);selected={id:item.id,title:item.title,summary:item.summary,source:item.source,files:item.files,previewPath:item.files.includes('index.html')?join('upwork-deliverables',project,'index.html'):null};
 for(const name of docNames){const value=await optional(join('upwork-deliverables',project,name),180000);if(value!==null)documents[name]=value;}
 if(selected.previewPath)html=await optional(selected.previewPath,800000);
 }
 return {structuredContent:{device_id:deviceId,generatedAt:new Date().toISOString(),projects,selected},content:[{type:'text',text:selected?`Opened ${selected.title}: ${selected.files.length} files. Review the interactive demo and application documents in the chat component. This does not publish or submit anything.`:`Opened Upwork Studio with ${projects.length} saved packages. Select one to inspect its demo and drafts.`}],_meta:{studio:{documents,html}}};
}
export function registerStudio(r){
 const inputSchema={project:projectId.optional()};
 for(const [name,render] of [['studio_open',true],['studio_read',false]]){
 r.registerTool(name,{title:render?'Open Upwork Studio':'Read application package',description:render?'Use this when the user wants an interactive Upwork workspace inside chat. Opens saved packages with demo preview, proposal, screening answers, research and QA. Call after building or updating a deliverable; omit project to list packages. Does not submit or publish.':'Use this to refresh an existing Studio component or inspect a saved application package. Returns current workspace data without rendering a new component.',inputSchema,outputSchema,_meta:{ui:{...(render?{resourceUri:STUDIO_URI}:{}),visibility:['model','app']},'openai/widgetAccessible':true,...(render?{'openai/outputTemplate':STUDIO_URI,'openai/toolInvocation/invoking':'Opening your studio','openai/toolInvocation/invoked':'Studio ready'}:{})}},a=>studioSnapshot(a.project));
 r.tools.get(name).config.annotations={readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false};
 }
 r.registerTool('studio_visual',{title:'Show interactive visual',description:'Use this when the user wants a custom interactive diagram, dashboard, calculator, prototype or demo directly in chat. First write a self-contained HTML file in the workspace using files_write, then pass its path here. Bundle CSS and JavaScript inline; external assets and live API connections are not part of this offline preview. The original file remains available for normal deployment. Does not publish the file.',inputSchema:{path:z.string().min(1).max(500),title:z.string().min(1).max(180).default('Interactive preview')},outputSchema,_meta:{ui:{resourceUri:STUDIO_URI,visibility:['model','app']},'openai/outputTemplate':STUDIO_URI,'openai/widgetAccessible':true}},async a=>{
 if(!/\.html?$/i.test(a.path))throw Error('Use a self-contained HTML file');const html=(await boundedRead(a.path,800000)).toString('utf8');
 return {structuredContent:{device_id:deviceId,generatedAt:new Date().toISOString(),projects:[],selected:{id:'visual',title:a.title,summary:'Interactive file preview',source:a.path,files:[a.path],previewPath:a.path}},content:[{type:'text',text:`Showing ${a.title} as an interactive chat component from ${a.path}. Local preview; not a public deployment.`}],_meta:{studio:{documents:{},html,visualOnly:true}}};
 });
 r.tools.get('studio_visual').config.annotations={readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false};
}
export function registerStudioResource(server){
 server.registerResource('upwork-studio',STUDIO_URI,{mimeType:'text/html;profile=mcp-app'},async()=>({contents:[{uri:STUDIO_URI,mimeType:'text/html;profile=mcp-app',text:await fs.readFile(fileURLToPath(new URL('../web/dist/studio.html',import.meta.url)),'utf8'),_meta:{ui:{prefersBorder:true,csp:{connectDomains:[],resourceDomains:[]}},'openai/widgetDescription':'Interactive Upwork Studio: saved application packages, demo preview, proposal editor, QA and follow-up requests in chat.','openai/ui':{availableDisplayModes:['inline','fullscreen']}}}]}));
}
