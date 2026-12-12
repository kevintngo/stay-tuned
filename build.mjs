import {build} from 'esbuild';
import {readFileSync as read,writeFileSync as write,copyFileSync as copy} from 'node:fs';
const data=(name,type)=>'data:'+type+';base64,'+read(name).toString('base64');
const fonts=[['Anton','anton',400],['Plex','ibm-plex-mono',500],['Plex','ibm-plex-mono',700]].map(([name,dir,w])=>`@font-face{font-family:${name};src:url(${data('node_modules/@fontsource/'+dir+'/files/'+dir+'-latin-'+w+'-normal.woff2','font/woff2')});font-weight:${w}}`).join('\n');
const sound=Object.fromEntries(Object.keys(JSON.parse(read('assets/sources.json'))).filter(n=>n!='CC0').map(n=>[n,read('assets/'+n+'.wav').toString('base64')]));
const script=(await build({entryPoints:['src/play.js'],platform:'browser',target:'es2020',bundle:true,minify:true,write:false,define:{__TEST__:process.argv.includes('--test')?'true':'false'}})).outputFiles[0].text;
const licenses=['three/LICENSE','@fontsource/anton/LICENSE','@fontsource/ibm-plex-mono/LICENSE'].map(n=>read('node_modules/'+n,'utf8')).join('\n');
write('LICENSES.txt',licenses);
const html=read('src/tape.html','utf8'),css=fonts+read('src/tape.css','utf8');
const notices='\n<!--\n'+licenses+'\nCC0 samples from VSCO 2 CE by Sam Gossner and Simon Dalzell, cutting by Elan Hickler. https://github.com/sgossner/VSCO-2-CE\n-->';
const game='const RECORDINGS='+JSON.stringify(sound)+';\n'+script;
const icon='<link rel="icon" href="'+data('docs/favicon.svg','image/svg+xml')+'">';
write('index.html',html.replace('<!--metadata-->',icon).replace('/*style*/',()=>css).replace('#ART#',()=>data('assets/broadcast.png','image/png')).replace('/*game*/',()=>game.replace(/<\/script/gi,'<\\/script'))+notices);
if(!process.argv.includes('--test')){
 const watch='<button id="watch" aria-haspopup="dialog"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 4h20v16H2zM6 4v16M18 4v16M2 9h4m-4 6h4m12-6h4m-4 6h4"/><path fill="currentColor" stroke="none" d="M10 8l6 4-6 4z"/></svg>Trailer</button>';
 const page=html.replace('<!--metadata-->',read('src/social.html','utf8'))
  .replace('<style>/*style*/</style>','<link rel="stylesheet" href="game.css">')
  .replace('#ART#','broadcast.png').replace('<!--watch-->',watch).replace('<!--theater-->',read('src/theater.html','utf8'))
  .replace('<script>/*game*/</script>','<script src="game.js?v=2"></script>');
 write('docs/index.html',page);
 write('docs/game.css',css+'\n'+read('src/theater.css','utf8'));
 write('docs/game.js',game+'\n'+read('src/theater.js','utf8')+'\n/*\n'+licenses+'\n*/');
 write('docs/.nojekyll','');
 copy('assets/broadcast.png','docs/broadcast.png')
}
