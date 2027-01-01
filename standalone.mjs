import {build} from 'vite'
import fs from 'node:fs'
const embed=path=>'data:'+({svg:'image/svg+xml',webp:'image/webp'}[path.split('.').pop()])+';base64,'+fs.readFileSync('public'+path).toString('base64')
const media=Object.fromEntries(['images','icons'].flatMap(folder=>fs.readdirSync('public/'+folder).filter(a=>!a.startsWith('hero.')).map(a=>'/'+folder+'/'+a)).concat(['/avatar.svg','/bowl.svg',...fs.readdirSync('public').filter(x=>/^map\d+\.svg$/.test(x)).map(x=>'/'+x)]).map(p=>[p,embed(p)]))
const output=await build({
 logLevel:'error',
 plugins:[{name:'portable',enforce:'pre',transform(s,id){
 if(id.endsWith('/main.jsx')||id.endsWith('/Explore.jsx'))return s.replace("const MapView = lazy(() => import('./MapView'))","import MapView from './MapView'").replaceAll("src={'/images/' + f.id + '.webp'}","src={window.localMedia['/images/' + f.id + '.webp']}").replace("src={'/icons/' + icon + '.svg'}","src={window.localMedia['/icons/' + icon + '.svg']}").replace(/src="(\/(?:avatar|bowl)\.svg)"/g,"src={window.localMedia['$1']}")
 if(id.endsWith('/MapView.jsx'))return s.replace("'/map' + place.city + '.svg'","window.localMedia['/map' + place.city + '.svg']").replace(/const tiles = L\.tileLayer[\s\S]+?const plain =/,"map.attributionControl.addAttribution('© OpenStreetMap'); map.setMinZoom(8);map.setMaxZoom(18);const plain =")
 }}],
 build:{write:false,cssCodeSplit:false,modulePreload:false,assetsInlineLimit:1000000,rolldownOptions:{input:'src/main.jsx',output:{format:'iife'}}}
})
const files=output.output
let css=files.find(f=>f.fileName.endsWith('.css')).source.replaceAll('/images/hero.webp',embed('/images/hero.webp'))
const js=files.find(f=>f.type==='chunk').code.replaceAll('</script','<\\/script')
const licenses=fs.readdirSync('public/licenses').map(name=>fs.readFileSync('public/licenses/'+name,'utf8')).join('\n').replaceAll('--','—')
const html=fs.readFileSync('index.html','utf8').replace('/bowl.svg',media['/bowl.svg']).replace('</head>',()=>'<style>'+css+'</style></head>').replace(/<script .+?<\/script>/,()=>'<script>window.localMedia='+JSON.stringify(media)+';</script><script>'+js+'</script><!--'+licenses+'-->')
fs.writeFileSync('AnDau.html',html)
console.log(files.map(f=>f.fileName),html.length,css.match(/url\((?!["']?data:)[^)]{1,100}\)/g))
