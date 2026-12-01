/* 폴리곤 덩어리: 누를 때마다(「모양 바꾸기」) 다른 모양이 나오는 자연물.
   bg_maker.html 의 폴리곤 스타일이 공·원기둥을 각지고 울퉁불퉁하게 바꾼다. */
(function(){
"use strict";
var G=window.BGH, n=G.n, p=G.pack('폴리곤 덩어리');
function lump(k,x,y,z,rx,ry,rz,c){ k.sphere(rx,x,y,z,c,{sy:ry/rx,sz:rz/rx,edge:true}); }
function pick(k,a){ return a[Math.floor(k.rand()*a.length)]; }
var STONE=['#8b877f','#9c978c','#77736b'], LEAF=['#5f8f46','#4f7a3a','#76a352'];

p('poly_boulder','폴리곤 바위','floor','single faceted low-poly boulder',[1.6,1.1,1.2],function(k,w,h,d){
  lump(k,0,h*.46,0,w*.44,h*.52,d*.44,pick(k,STONE)); var s=k.rand()<.5?-1:1; lump(k,s*w*.3,h*.2,d*.18,w*.19,h*.22,d*.22,pick(k,STONE)); });
p('poly_rocks','폴리곤 바위 무리','floor','cluster of faceted rocks',[3,1.4,1.6],function(k,w,h,d){
  lump(k,w*(k.rand()-.5)*.2,h*.48,-d*.1,w*.22,h*.5,d*.34,pick(k,STONE));
  G.each(5,function(i,t){ var r=w*(.08+k.rand()*.09), rh=h*(.16+k.rand()*.24); lump(k,t*w*.78,rh*.85,d*(k.rand()-.35)*.5,r,rh,Math.min(r,d*.26),pick(k,STONE)); }); });
p('poly_mountain','폴리곤 산','floor','faceted low-poly mountain backdrop',[16,7,2],function(k,w,h,d){
  [[-.24,.7],[.04,1],[.28,.62]].forEach(function(q,i){ var mw=w*(.38+k.rand()*.1), mh=h*q[1]*(i===1?1:.8+k.rand()*.25), x=w*q[0]+w*(k.rand()-.5)*.06, z=(i===1?-.12:.1)*d;
    k.cyl(mw*.04,mw*.5,mh,x,mh/2,z,['#7f93a8','#6c8196','#93a6b8'][i],{seg:7,sz:d*.7/mw});
    if(i===1) k.cyl(mw*.032,mw*.15,mh*.24,x,mh*.885,z,'#eef2f6',{seg:7,sz:d*.74/mw}); }); });
p('poly_hill','폴리곤 언덕','floor','low faceted grassy hill',[9,2.2,3],function(k,w,h,d){
  lump(k,-w*.1,0,0,w*.38,h*.96,d*.44,'#6f9a4a'); lump(k,w*.24,0,d*.05,w*.25,h*(.5+k.rand()*.25),d*.4,'#82aa58'); });
p('poly_bush','폴리곤 덤불','floor','faceted round bush',[1.3,.9,1],function(k,w,h,d){
  lump(k,0,h*.52,0,w*.32,h*.48,d*.38,pick(k,LEAF)); [-1,1].forEach(function(s){ lump(k,s*w*(.26+k.rand()*.06),h*.3,d*(k.rand()-.5)*.3,w*.2,h*.31,d*.28,pick(k,LEAF)); }); });
p('poly_tree','폴리곤 나무','floor','faceted low-poly broadleaf tree',[3,4.2,2.4],function(k,w,h,d){
  k.cyl(w*.05,w*.085,h*.55,0,h*.275,0,'#5a3a22',{seg:6}); lump(k,0,h*.74,0,w*.32,h*.24,d*.36,pick(k,LEAF));
  G.each(4,function(i){ var s=i%2?1:-1; lump(k,s*w*(.2+k.rand()*.1),h*(.56+Math.floor(i/2)*.2+k.rand()*.06),d*(k.rand()-.5)*.35,w*.2,h*.14,d*.25,pick(k,LEAF)); }); });
p('poly_pine','폴리곤 침엽수','floor','faceted low-poly pine tree',[2,4.4,2],function(k,w,h,d){
  k.cyl(w*.06,w*.09,h*.25,0,h*.125,0,'#5a3a22',{seg:6}); var c=3+Math.floor(k.rand()*2);
  for(var i=0;i<c;i++){ var t=i/c, r=w*.48*(1-t*.62), th=h*.82/c*1.5; k.cyl(0,r,th,0,Math.min(h-th/2,h*.18+h*.82*t+th/2),0,pick(k,['#3f6a3a','#4a7a40','#365c34']),{seg:7,sz:d/w}); } });
p('poly_forest','폴리곤 숲 덩어리','floor','row of faceted trees as forest backdrop',[10,4,2],function(k,w,h,d){
  var c=n(w/1.3,4,12); G.each(c,function(i,t){ var th=h*(.55+k.rand()*.45), x=t*w*.9, z=d*(k.rand()-.5)*.5, r=w*.9/c*.75;
    k.cyl(r*.12,r*.18,th*.4,x,th*.2,z,'#4a3020',{seg:5}); if(k.rand()<.5) k.cyl(0,r,th*.75,x,th*.625,z,pick(k,LEAF),{seg:6,sz:Math.min(1,d*.3/r)}); else lump(k,x,th*.66,z,r,th*.34,Math.min(r,d*.3),pick(k,LEAF)); }); });
p('poly_cloud','폴리곤 구름','air','faceted low-poly cloud',[3.4,1.2,1.2],function(k,w,h,d){
  lump(k,0,h*.55,0,w*.23,h*.45,d*.42,'#f4f6f8'); [-1,1].forEach(function(s){ lump(k,s*w*.25,h*.4,0,w*.17,h*(.28+k.rand()*.08),d*.35,'#eef0f4'); lump(k,s*w*.39,h*.32,0,w*.1,h*.2,d*.25,'#e4e8ee'); }); });
p('poly_ice','폴리곤 얼음 덩어리','floor','faceted ice chunks',[1.8,1.4,1.2],function(k,w,h,d){
  lump(k,-w*.08,h*.45,0,w*.27,h*.52,d*.36,'#bfe4f0'); G.each(4,function(i,t){ var ih=h*(.3+k.rand()*.4); k.cyl(w*.02,w*(.07+k.rand()*.05),ih,t*w*.76,ih/2,d*(i%2?.24:-.2),'#a4d4e8',{seg:5}); }); });
})();
