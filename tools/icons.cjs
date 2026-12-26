const fs=require("fs"),l=require("lucide"),sharp=require("sharp");
const icons="Layers LayoutGrid History BookOpen BookOpenText Sparkles Settings Smartphone MonitorSmartphone Shuffle ChevronDown ChevronUp ChevronLeft ChevronRight X Check ArrowRight Palette Star Plus Search Download Upload Trash2 RotateCcw RotateCw Copy Pencil Move GripVertical ArrowUp ArrowDown RefreshCw Lock LockOpen Sun Moon Eye EyeOff CircleHelp NotebookPen Info Feather SlidersHorizontal SquarePen WandSparkles Loader CircleCheck Unplug Wifi ZoomIn ZoomOut Share2 Hand MousePointerClick Menu KeyRound House Bookmark Send ArrowLeft PanelTop LayoutTemplate Link2 ExternalLink TriangleAlert Dices Github List Calendar Heart CircleX Image CalendarDays Filter FileJson FolderOpen".split(" ");
const data={};for(const name of icons){if(!l[name]){console.log('skip',name);continue}data[name]=l[name].map(([t,attrs])=>'<'+t+' '+Object.entries(attrs).filter(([k])=>k!=='key').map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')}
fs.writeFileSync("web/vendor/icons.js",'window.GLYPHS='+JSON.stringify(data)+';\n');
(async()=>{let list=[16,24,32,40,48,64,96,128,256],header=Buffer.alloc(6+16*list.length),bufs=[header],pos=header.length;header.writeUInt16LE(1,2);header.writeUInt16LE(list.length,4);
for(const [i,n] of [...list,192,512].entries()){
const png=await sharp('web/wheel.svg',{density:240}).resize(n,n).png().toBuffer();
if(i>=list.length){fs.writeFileSync('web/wheel-'+n+'.png',png);continue}
const offset=i*16+6;header[offset]=header[offset+1]=n%256;header.writeUInt16LE(1,offset+4);header.writeUInt16LE(32,offset+6);header.writeUInt32LE(png.length,offset+8);header.writeUInt32LE(pos,offset+12);bufs.push(png);pos+=png.length}
fs.writeFileSync('web/wheel.ico',Buffer.concat(bufs));})();
