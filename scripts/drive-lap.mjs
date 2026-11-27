import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:960,height:600}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.goto('http://127.0.0.1:5173');await page.waitForFunction(()=>!!window.__APEX_TEST__);
const mode=process.argv[2]??'Time Trial';
await page.evaluate(mode=>{window.__APEX_TEST__.store.getState().updateSettings({quality:'low',volume:0});window.__APEX_TEST__.session.getState().start({track:'night-city',mode,laps:1,difficulty:0,event:undefined});},mode);
await page.waitForFunction(()=>window.__APEX_TEST__.session.getState().screen==='RACING',{},{timeout:60000});
const start=Date.now();let last=-1,lastLog=0;
await page.keyboard.down('KeyW');
while(Date.now()-start<180000){
 const info=await page.evaluate(()=>{
  const d=window.__APEX_TEST__,r=d.runtime,b=d.route();let best=Infinity,nearest=0;
  b.points.forEach((p,i)=>{const distance=(p.x-r.player.x)**2+(p.z-r.player.z)**2;if(distance<best){best=distance;nearest=i;}});
  const target=b.points[(nearest+Math.max(6,Math.floor(r.speed*.13)))%b.points.length];
  const dx=target.x-r.player.x,dz=target.z-r.player.z,fx=Math.sin(r.player.yaw),fz=Math.cos(r.player.yaw);
  const error=Math.atan2(fx*dz-fz*dx,fx*dx+fz*dz);
  return {screen:d.session.getState().screen,speed:r.speed,time:r.time,cp:r.checkpoint,lap:r.lap,error,pos:r.player,fps:r.fps,near:Math.sqrt(best),rivals:r.rivals,keys:[...d.input.keys]};
 });
 if(info.cp!==last||Date.now()-lastLog>10000){lastLog=Date.now();console.log(JSON.stringify(info));last=info.cp;}
 if(info.screen==='RESULTS')break;
 if(info.near>6&&info.speed<3)await page.keyboard.press('KeyR');
 if(info.speed>55){await page.keyboard.up('KeyW');}else await page.keyboard.down('KeyW');
 if(info.error>.025){await page.keyboard.up('KeyD');await page.keyboard.down('KeyA');}else if(info.error<-.025){await page.keyboard.up('KeyA');await page.keyboard.down('KeyD');}else{await page.keyboard.up('KeyA');await page.keyboard.up('KeyD');}
 await page.waitForTimeout(80);
}
await page.keyboard.up('KeyW');await page.keyboard.up('KeyA');await page.keyboard.up('KeyD');
const data=await page.evaluate(()=>({runtime:window.__APEX_TEST__.runtime,screen:window.__APEX_TEST__.session.getState().screen}));
const wallSeconds=(Date.now()-start)/1000;
await page.screenshot({path:mode==='Quick Race'?'artifacts/screenshots/rivals-finish.png':'artifacts/screenshots/full-lap.png'});
if(data.screen==='RESULTS'){await page.getByRole('button',{name:'CLAIM REWARD',exact:true}).click();const credits=await page.locator('.credits').count();console.log('claim',await page.getByRole('button',{name:'REWARD SAVED ✓',exact:true}).isDisabled(),credits);await page.reload();await page.waitForTimeout(500);data.postClaim=await page.evaluate(()=>{const save=JSON.parse(localStorage.getItem('apex-velocity-save'));return {credits:save.profile.credits,lastResult:save.profile.results.at(-1)};});console.log('persisted',await page.locator('.credits').textContent());}
await fs.writeFile(mode==='Quick Race'?'artifacts/rivals-lap.json':'artifacts/drive-lap.json',JSON.stringify({wallSeconds,...data,errors},null,2));
if(data.screen!=='RESULTS'||errors.length)process.exitCode=1;
console.log('FINAL',data.screen,data.runtime.time,data.runtime.distance,'errors',errors);await browser.close();

