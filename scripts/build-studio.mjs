import {build} from 'esbuild';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const bundle=await build({entryPoints:['web/studio.js'],bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true,write:false});
const html=(await readFile('web/studio.html','utf8')).replace('<!-- STUDIO_SCRIPT -->',()=>`<script type="module">${bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')}</script>`);
await mkdir('web/dist',{recursive:true});await writeFile('web/dist/studio.html',html);console.log(`Built Studio: ${Buffer.byteLength(html)} bytes`);
