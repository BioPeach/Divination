/* Run node tools/guide.cjs to refresh the user manual from in-app help. */
const fs=require('node:fs'),path=require('node:path');
global.window=global;
require('../web/guide.js');
const guide=window.READING_GUIDE;
const dest=path.join(__dirname,'..','docs','guide.md');
const out=[
 '# 占卜使用说明',
 '[返回项目介绍](../README.md)　·　[下载最新版本](https://github.com/BioPeach/Divination/releases/latest)　·　[遇到问题](https://github.com/BioPeach/Divination/issues/new/choose)',
 '初次使用 Windows 版，请下载 Divination-Windows.exe，放在可写的独立文件夹里，双击启动。已经安装过的用户可以直接在「设置 → 版本更新」检查新版。应用内点「设置 → 使用说明」也能离线查看下面的操作步骤。',
 '> **排盘与解读在本机完成，默认不上传您的问题、出生资料和记录。** 主动开启同步后，已保存的记录会加密传到指定的 WebDAV 服务器。设备联动会与配对设备共享当前牌桌。分享图片和文案前请检查其中的个人信息。',
 '## 直接找到想做的事',
 guide.slice(0,10).map(([id,title])=>'['+title.split(' · ')[0]+'](#'+id+')').join('　·　'),
 guide.slice(10).map(([id,title])=>'['+title+'](#'+id+')').join('　·　'),
 '![首页按需选阵](home.png)'
];
for(const [id,title,...paragraphs] of guide){
 out.push('<a id="'+id+'"></a>','## '+title,...paragraphs);
 if(id==='t')out.push('![时间之流的提问框和三个位置](table.png)');
 if(id==='l')out.push('![首页的十种方式](methods.png)');
 if(id==='ziwei')out.push('<img src="bazi.png" alt="八字四柱与大运示例" width="310">　<img src="ziwei.png" alt="紫微十二宫与流年切换示例" width="310">');
 if(id==='astro')out.push('<img src="astro.png" alt="西洋占星本命盘示例" width="330">');
 if(id==='custom')out.push('![卡背库预设和上传入口](backs.png)');
}
out.push('## 常见问题',
 '**找不到上一次排盘？** 先确认当时是否勾选了保存，再到「记录」中按方式名称搜索。独立手机版、扫码联动页面和电脑版各自保存本机记录。未保存的出生资料无法从历史中恢复。',
 '**洗牌或起卦按钮无法继续？** 检查当前牌阵是否要求提问、日期和时间是否填全、手动录入是否重复选牌。六爻需从下向上录入六个点数。',
 '**手机如何使用？** 和电脑一起抽牌可直接扫码联动。单独部署时下载 Divination-Mobile.zip，解压并将完整目录放在 HTTPS 静态网站。首次联网加载并缓存完成后可离线使用。',
 '**网站更新后仍是旧界面或缺图？** 确认上传了整个解压目录，保留原来的文件名、大小写和子目录。联网打开页面，关闭旧标签页或主屏幕窗口后重新进入。不要直接清除网站数据，以免丢失记录。',
 '解读适合练习和自我观察。欢迎在 [Issues](https://github.com/BioPeach/Divination/issues/new/choose) 补充资料或提交疑问，附上版本、方式、操作步骤和虚构示例即可。');

// Keep both guides on the same immutable artwork. --local is for offline copies.
const imageRevision='f7befca2abae6bfaca691700b4fc5f376724e04b';
const galleryRevision='9f38c4114dd0a2808143b0364fc12f416d9ebc41';
const cdn='https://gcore.jsdelivr.net/gh/BioPeach/Divination@';
const local=process.argv.includes('--local');
const check=process.argv.includes('--check');
const readme=path.join(__dirname,'..','README.md');
const read=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
function render(file,source){
 const root=file===readme;
 const images=new Set();
 const md=source.replace(/(!\[[^\]]*\]\(|<img\b[^>]*?\bsrc=")([^")]+\.png)(?=[" )])/g,(_,start,url)=>{
  const filePath=url.replace(/^https:\/\/gcore\.jsdelivr\.net\/gh\/BioPeach\/Divination@[a-f0-9]{40}\//,'');
  const name=root||filePath.startsWith('docs/')?filePath:'docs/'+filePath;
  if(!/^(?:docs\/[\w-]+|web\/wheel-192)\.png$/.test(name)||!fs.existsSync(path.join(__dirname,'..',name)))throw Error('配图不存在 '+name);
  images.add(name);
  const prefix=cdn+(name.startsWith('docs/show-')?galleryRevision:imageRevision)+'/';
  return start+(local?(root?name:path.basename(name)):prefix+name);
 });
 if(root){
  for(const key of ['l','yi','lots','bazi','ziwei','astro','oracle','kipper','rune']){
   if(!images.has('docs/show-'+key+'.png'))throw Error('缺少图览配图 '+key);
   if(!md.includes('href="docs/guide.md#'+key+'"')||!guide.some(([id])=>id===key))throw Error('缺少图览教程 '+key);
  }
 }
 if(!images.has('docs/table.png'))throw Error('缺少时间之流示例图');
 if(check){
  if(read(file)!==md)throw Error(path.basename(file)+' 需要重新生成');
 }else fs.writeFileSync(file,md);
 console.log(path.basename(file),images.size,local?'local':'pinned');
}
render(readme,read(readme));
render(dest,out.join('\n\n')+'\n');
