/* 장면 배경 51~75: 판타지·이세계 (중세 유럽풍). 부품 + 장면. scenes.js 뒤에 불러온다. */
(function(){
"use strict";
var G=window.BGH, PI=G.PI, n=G.n, p=G.pack('장면 소품');

// ───── 그리기 도우미
function arch(hw,rise){ var a=[],i; for(i=0;i<=10;i++){ var t=PI*i/10; a.push([Math.cos(t)*hw,Math.sin(t)*rise]); } return a; }
// 위가 둥근 창/문: 아래 y0, 전체 높이 hh
function aw(k,x,y0,ww,hh,z,dp,c,o){ var r=Math.min(hh*.35,ww*.5); k.box(ww,hh-r,dp,x,y0+(hh-r)/2,z,c,o); k.poly(arch(ww/2,r),dp,x,y0+hh-r,z,c,o); }
function bar(k,x1,y1,x2,y2,t,z,dp,c){ var dx=x2-x1, dy=y2-y1; k.box(Math.sqrt(dx*dx+dy*dy),t,Math.min(t,dp),(x1+x2)/2,(y1+y2)/2,z,c,{rz:Math.atan2(dy,dx)}); }
function flame(k,x,y,s,z){ k.poly([[-s*.3,0],[s*.3,0],[s*.36,s*.4],[0,s],[-s*.34,s*.45]],s*.4,x,y,z||0,'#ffb03a',{glow:true,edge:false}); }
function barrelAt(k,x,y,r,h,z){ k.cyl(r*.84,r*.84,h,x,y+h/2,z,'wood',{seg:12}); k.cyl(r,r,h*.45,x,y+h/2,z,'wood',{seg:12}); [.16,.84].forEach(function(t){ k.cyl(r*.92,r*.92,h*.07,x,y+h*t,z,'dark',{seg:12}); }); }
function bottle(k,x,y,r,h,z,c,o){ k.cyl(r,r,h*.62,x,y+h*.31,z,c,o||{seg:8}); k.cyl(r*.35,r*.6,h*.28,x,y+h*.76,z,c,{seg:8}); k.cyl(r*.4,r*.4,h*.1,x,y+h*.95,z,'woodD',{seg:6}); }

// ───── 먼 풍경 · 건물
p('setc_royal_castle','왕궁 첨탑 성','floor','grand royal castle with many blue spires',[22,17,5],function(k,w,h,d){
  k.box(w*.96,h*.22,d*.7,0,h*.11,0,'#d8d2c0'); G.each(12,function(i,t){ k.box(w*.035,h*.03,d*.7,t*w*.94,h*.235,0,'#d8d2c0'); });
  k.box(w*.52,h*.24,d*.6,0,h*.34,-d*.08,'#e8e2d0'); k.poly([[-w*.28,0],[w*.28,0],[w*.2,h*.1],[-w*.2,h*.1]],d*.55,0,h*.46,-d*.1,'#3a5a8a');
  [[0,.76,.075,.24],[-.2,.58,.055,.17],[.2,.58,.055,.17],[-.34,.46,.06,.18],[.34,.46,.06,.18],[-.46,.34,.04,.14],[.46,.34,.04,.14],[-.1,.66,.03,.15],[.1,.66,.03,.15]].forEach(function(q,i){
    var x=w*q[0], th=h*q[1], r=w*q[2]*.66, z=i===0?-d*.12:(i>6?-d*.2:d*.18);
    k.cyl(r,r,th,x,th/2,z,i%2?'#d8d2c0':'#e8e2d0',{seg:10,sz:d/w*4.4}); k.cyl(r*1.18,r*1.1,h*.025,x,th,z,'stone',{seg:10,sz:d/w*4.4});
    k.cyl(0,r*1.25,h*q[3],x,th+h*q[3]/2,z,'#3a5a8a',{seg:10,sz:d/w*4.4}); k.box(w*.006,h*.1,d*.04,x,th*.78,z+r*Math.min(1,d/w*4.4),'night'); });
  k.box(w*.004,h*.05,d*.02,0,h*.975,-d*.12,'dark'); k.poly([[0,0],[w*.045,h*.012],[0,h*.026]],d*.02,w*.002,h*.97,-d*.12,'red');
  aw(k,0,0,w*.09,h*.17,d*.36,d*.03,'night'); G.each(5,function(i,t){ aw(k,t*w*.4,h*.3,w*.026,h*.09,d*.23,d*.03,'night'); });
  [-.36,-.24,-.13,.13,.24,.36].forEach(function(x){ aw(k,w*x,h*.07,w*.022,h*.08,d*.36,d*.02,'night'); });
});
p('setc_city_roofs','지붕 가득 시가지','floor','dense cluster of red roofed town houses',[16,6,4],function(k,w,h,d){
  var cols=['#9a4a32','#7a3a2a','#a8603a','#55606e'];
  G.each(11,function(i,t){ var cw=w/11, x=t*w*.94, back=i%2, bh=h*(.28+k.rand()*.22+(back?.2:0)), z=back?-d*.24:d*.2, ww=cw*(back?1.15:1.05);
    k.box(ww,bh,d*.4,x,bh/2,z,i%3?'paper':'#c8b494'); G.gable(k,ww*1.14,Math.min(h-bh,h*.3),d*.46,bh,cols[i%4],x,z);
    k.box(ww*.22,bh*.22,d*.02,x-ww*.18,bh*.62,z+d*.21,'night'); k.box(ww*.22,bh*.22,d*.02,x+ww*.2,bh*.62,z+d*.21,'night');
    if(i%3===0) k.box(ww*.12,h*.16,d*.1,x+ww*.24,bh+h*.12,z,'stone'); });
  var cx=w*.07; k.box(w*.07,h*.7,d*.3,cx,h*.35,-d*.05,'#d8d2c0'); k.cyl(0,Math.min(w*.055,d*.3),h*.3,cx,h*.85,-d*.05,'#3a5a8a',{seg:4,ry:PI/4}); k.cyl(w*.018,w*.018,d*.04,cx,h*.6,d*.11,'dark',{rx:PI/2});
});
p('setc_rampart','긴 도시 성벽','floor','long city rampart with round turrets',[18,4.5,2],function(k,w,h,d){
  k.box(w*.96,h*.55,d*.6,0,h*.275,0,'#c4bcaa'); G.each(16,function(i,t){ k.box(w*.032,h*.1,d*.6,t*w*.95,h*.6,0,'#c4bcaa'); });
  k.box(w*.96,h*.03,d*.66,0,h*.45,0,'stone');
  [-.46,-.17,.17,.46].forEach(function(x){ var r=Math.min(w*.035,d*.48); k.cyl(r,r*1.08,h*.72,w*x,h*.36,0,'#d8d2c0',{seg:10}); k.cyl(0,r*1.12,h*.28,w*x,h*.86,0,'#7a3a2a',{seg:10}); k.box(w*.008,h*.12,d*.04,w*x,h*.52,r,'night'); });
  aw(k,0,0,w*.08,h*.38,d*.31,d*.03,'night');
});
p('setc_grand_gate','왕국 대성문','floor','huge royal city gate with twin towers',[12,9,2.5],function(k,w,h,d){
  [-1,1].forEach(function(s){ var x=s*w*.37; k.cyl(w*.115,w*.125,h*.72,x,h*.36,0,'#d8d2c0',{seg:12,sz:d/(w*.25)}); k.cyl(w*.13,w*.12,h*.05,x,h*.74,0,'stone',{seg:12,sz:d/(w*.26)}); k.cyl(0,w*.13,h*.22,x,h*.87,0,'#3a5a8a',{seg:12,sz:d/(w*.26)});
    G.each(3,function(i){ aw(k,x,h*(.2+i*.17),w*.026,h*.08,d*.5,d*.04,'night'); });
    k.poly([[-w*.035,0],[w*.035,0],[w*.035,-h*.3],[0,-h*.25],[-w*.035,-h*.3]],d*.03,s*w*.215,h*.56,d*.37,'red'); k.box(w*.03,h*.05,d*.02,s*w*.215,h*.46,d*.4,'brass'); });
  [-1,1].forEach(function(s){ k.box(w*.1,h*.64,d*.6,s*w*.21,h*.32,0,'#c4bcaa'); });
  k.box(w*.52,h*.16,d*.6,0,h*.65,0,'#c4bcaa'); G.each(7,function(i,t){ k.box(w*.04,h*.06,d*.6,t*w*.5,h*.76,0,'#c4bcaa'); });
  [-1,1].forEach(function(s){ k.poly([[s*w*.16,h*.57],[s*w*.16,h*.4],[s*w*.12,h*.52],[s*w*.04,h*.57]],d*.58,0,0,0,'#c4bcaa'); });
  G.each(7,function(i,t){ k.box(w*.008,h*.12,d*.06,t*w*.3,h*.52,-d*.05,'dark'); k.cyl(w*.008,0,h*.025,t*w*.3,h*.447,-d*.05,'metal'); });
  k.box(w*.32,h*.012,d*.07,0,h*.52,-d*.04,'dark');
  [-1,1].forEach(function(s){ k.box(w*.025,h*.46,d*.9,s*w*.145,h*.23,0,'woodD'); });
  k.poly([[0,h*.07],[w*.045,h*.045],[w*.03,-h*.035],[0,-h*.065],[-w*.03,-h*.035],[-w*.045,h*.045]],d*.05,0,h*.66,d*.32,'brass');
});
p('setc_fountain','광장 분수대','floor','tiered stone plaza fountain with water',[4,3,4],function(k,w,h,d){
  var s=d/w; k.cyl(w*.48,w*.5,h*.16,0,h*.08,0,'stone',{seg:16,sz:s}); k.cyl(w*.43,w*.43,h*.03,0,h*.17,0,'#7fb4d4',{seg:16,sz:s}); k.torus(w*.46,w*.03,0,h*.18,0,'#d8d2c0',{rx:PI/2,sy:s,seg:24});
  k.cyl(w*.06,w*.09,h*.3,0,h*.31,0,'#d8d2c0',{sz:s}); k.cyl(w*.26,w*.1,h*.1,0,h*.49,0,'stone',{seg:16,sz:s}); k.cyl(w*.23,w*.23,h*.02,0,h*.55,0,'#7fb4d4',{seg:16,sz:s});
  k.cyl(w*.035,w*.05,h*.2,0,h*.65,0,'#d8d2c0',{sz:s}); k.cyl(w*.13,w*.05,h*.07,0,h*.76,0,'stone',{seg:14,sz:s}); k.cyl(w*.11,w*.11,h*.015,0,h*.8,0,'#7fb4d4',{seg:14,sz:s}); k.cyl(w*.01,w*.018,h*.18,0,h*.88,0,'#c4e4f4'); k.sphere(w*.03,0,h*.965,0,'#e4f4ff',{sy:h*.03/(w*.03),edge:false});
  G.each(8,function(i){ var a=i*PI/4; k.cyl(w*.008,w*.014,h*.36,Math.cos(a)*w*.25,h*.36,Math.sin(a)*d*.25,'#c4e4f4',{edge:false,seg:6}); k.cyl(w*.006,w*.01,h*.22,Math.cos(a)*w*.12,h*.67,Math.sin(a)*d*.12,'#c4e4f4',{edge:false,seg:6}); });
});
p('setc_king_statue','국왕 동상','floor','bronze king statue with sword on pedestal',[1.8,4.2,1.8],function(k,w,h,d){
  k.box(w,h*.07,d,0,h*.035,0,'stone'); k.box(w*.7,h*.28,d*.7,0,h*.21,0,'#d8d2c0'); k.box(w*.84,h*.05,d*.84,0,h*.375,0,'stone'); k.box(w*.4,h*.12,d*.04,0,h*.21,d*.36,'brass');
  var c='#5a7a6a'; [-1,1].forEach(function(s){ k.box(w*.13,h*.2,d*.14,s*w*.11,h*.5,0,c); });
  k.cyl(w*.18,w*.25,h*.24,0,h*.68,0,c,{seg:8,sz:.7}); k.poly([[-w*.3,0],[w*.3,0],[w*.18,h*.34],[-w*.18,h*.34]],d*.08,0,h*.45,-d*.2,'#466254');
  k.sphere(w*.12,0,h*.855,0,c,{sy:h*.05/(w*.12)}); k.cyl(w*.12,w*.09,h*.04,0,h*.915,0,'brass',{seg:6});
  G.bar(k,w*.16,h*.74,w*.38,h*.84,w*.09,0,c); k.box(w*.04,h*.2,d*.04,w*.4,h*.9,0,'metal'); k.box(w*.16,h*.015,d*.08,w*.4,h*.82,0,'brass');
  G.bar(k,-w*.17,h*.74,-w*.3,h*.6,w*.09,0,c); k.poly([[-w*.14,h*.07],[w*.1,h*.07],[w*.08,-h*.04],[-w*.02,-h*.08],[-w*.12,-h*.04]],d*.06,-w*.28,h*.6,d*.18,'brass');
});
p('setc_shop_house','중세 상점 건물','floor','medieval shop house with striped awning and sign',[4.4,5.6,2.4],function(k,w,h,d){
  k.box(w*.92,h*.36,d*.7,0,h*.18,-d*.1,'#c4bcaa'); k.box(w*.96,h*.34,d*.76,0,h*.53,-d*.08,'paper');
  [.37,.69].forEach(function(y){ k.box(w*.98,h*.025,d*.8,0,h*y,-d*.07,'woodD'); });
  G.each(5,function(i,t){ k.box(w*.025,h*.3,d*.02,t*w*1.14,h*.53,d*.31,'woodD'); });
  [-1,1].forEach(function(s){ aw(k,s*w*.18,h*.43,w*.17,h*.19,d*.31,d*.02,'night'); k.box(w*.012,h*.18,d*.02,s*w*.18,h*.52,d*.33,'woodL'); k.box(w*.2,h*.035,d*.1,s*w*.18,h*.425,d*.34,'wood'); G.bar(k,s*w*.29,h*.39,s*w*.45,h*.67,w*.022,d*.315,'woodD'); });
  G.gable(k,w,h*.29,d*.9,h*.7,'#7a3a2a'); k.box(w*.15,h*.09,d*.03,0,h*.78,d*.46,'night'); k.box(w*.09,h*.18,d*.14,-w*.28,h*.9,-d*.2,'stone');
  aw(k,-w*.27,0,w*.2,h*.26,d*.26,d*.03,'woodD'); k.box(w*.44,h*.17,d*.03,w*.17,h*.17,d*.26,'night'); k.box(w*.48,h*.025,d*.2,w*.17,h*.08,d*.32,'wood');
  G.each(5,function(i){ k.box(w*.05,h*.04,d*.08,w*(.01+i*.08),h*.11,d*.35,['red','green','brass','clay','red'][i]); });
  G.each(6,function(i){ k.box(w*.084,h*.018,d*.3,w*(-.04+i*.084),h*.3,d*.37,i%2?'paper':'red',{rx:.45}); });
  k.box(w*.18,h*.012,d*.04,-w*.41,h*.35,d*.35,'dark'); k.box(w*.13,h*.08,d*.05,-w*.43,h*.295,d*.4,'brass'); k.sphere(w*.025,-w*.43,h*.295,d*.45,'woodD');
});
p('setc_tall_house','뾰족지붕 높은 집','floor','tall narrow stone house with steep slate roof',[3.4,7,2.4],function(k,w,h,d){
  k.box(w*.82,h*.3,d*.8,0,h*.15,-d*.08,'stone'); k.box(w*.9,h*.22,d*.86,0,h*.41,-d*.05,'#c8a878'); k.box(w*.98,h*.18,d*.92,0,h*.61,-d*.03,'paper');
  [.3,.52,.7].forEach(function(y){ k.box(w,h*.018,d*.96,0,h*y,-d*.02,'woodD'); });
  k.poly([[-w*.5,0],[w*.5,0],[0,h*.29]],d*.9,0,h*.7,0,'#4a5264'); [-1,1].forEach(function(s){ G.bar(k,s*w*.48,h*.71,0,h*.985,w*.04,d*.47,'woodD'); k.box(w*.025,h*.17,d*.02,s*w*.28,h*.61,d*.44,'woodD'); G.bar(k,s*w*.05,h*.53,s*w*.26,h*.69,w*.025,d*.445,'woodD'); });
  aw(k,0,h*.74,w*.16,h*.09,d*.46,d*.02,'night');
  [[-.22,.56],[.22,.56],[-.2,.35],[.2,.35]].forEach(function(q){ k.box(w*.17,h*.1,d*.02,w*q[0],h*(q[1]+.04),d*.45,'night'); k.box(w*.012,h*.1,d*.02,w*q[0],h*(q[1]+.04),d*.47,'woodL'); [-1,1].forEach(function(s){ k.box(w*.05,h*.11,d*.02,w*q[0]+s*w*.12,h*(q[1]+.04),d*.455,'green'); }); });
  aw(k,w*.12,0,w*.22,h*.21,d*.33,d*.03,'woodD'); k.sphere(w*.015,w*.18,h*.09,d*.36,'brass'); aw(k,-w*.22,h*.08,w*.18,h*.14,d*.33,d*.02,'night'); k.box(w*.34,h*.02,d*.12,w*.12,h*.01,d*.38,'#a09c92');
});
p('setc_alley_wall','낡은 골목 건물벽','back','old plaster and brick alley house wall',[4,5,.25],function(k,w,h,d){
  k.box(w,h,d*.3,0,h/2,-d*.35,'#b4a488'); k.box(w,h*.2,d*.45,0,h*.1,-d*.25,'#6a665e');
  G.each(7,function(i,t){ k.box(w/7*.86,h*.07,d*.08,t*w*.98,h*.245,-d*.05,i%2?'stone':'#8b877f'); });
  [-1,1].forEach(function(s){ k.box(w*.035,h,d*.12,s*w*.48,h/2,-d*.14,'woodD'); }); k.box(w,h*.03,d*.15,0,h*.55,-d*.12,'woodD');
  aw(k,-w*.22,h*.02,w*.23,h*.4,-d*.05,d*.1,'woodD'); k.sphere(w*.015,-w*.15,h*.19,d*.08,'metal',{sz:d*.2/(w*.015)});
  [[.2,.34],[-.2,.73],[.24,.73]].forEach(function(q){ k.box(w*.2,h*.14,d*.08,w*q[0],h*q[1],-d*.12,'night'); k.box(w*.014,h*.14,d*.05,w*q[0],h*q[1],-d*.04,'wood'); k.box(w*.24,h*.018,d*.4,w*q[0],h*(q[1]-.08),0,'wood'); [-1,1].forEach(function(s){ k.box(w*.065,h*.15,d*.06,w*q[0]+s*w*.14,h*q[1],-d*.08,'#5a6a4a'); }); });
  G.each(9,function(i){ k.box(w*.09,h*.022,d*.05,w*(-.05+(i%3)*.095+(i>5?.04:0)),h*(.41+Math.floor(i/3)*.027),-d*.17,'clay'); });
  k.box(w*.022,h*.7,d*.18,w*.44,h*.62,d*.1,'dark');
});
p('setc_mansion','귀족 대저택','floor','grand noble mansion facade with columns',[15,9,4],function(k,w,h,d){
  k.box(w*.96,h*.07,d*.7,0,h*.035,-d*.08,'stone'); k.box(w*.94,h*.6,d*.55,0,h*.37,-d*.15,'#e8e0cc'); k.box(w*.98,h*.035,d*.62,0,h*.685,-d*.14,'paper'); k.box(w*.96,h*.025,d*.58,0,h*.38,-d*.14,'paper');
  k.poly([[-w*.49,0],[w*.49,0],[w*.4,h*.18],[-w*.4,h*.18]],d*.5,0,h*.7,-d*.18,'#4a5264');
  [-.36,-.27,-.18,.18,.27,.36,-.43,.43].forEach(function(x){ aw(k,w*x,h*.12,w*.044,h*.2,d*.13,d*.02,'night'); aw(k,w*x,h*.44,w*.044,h*.19,d*.13,d*.02,'night'); });
  k.box(w*.28,h*.65,d*.62,0,h*.395,-d*.1,'#d8cfb8'); G.gable(k,w*.34,h*.22,d*.25,h*.72,'#e8e0cc',0,d*.2); G.gable(k,w*.28,h*.17,d*.04,h*.735,'#c4bcaa',0,d*.34); k.sphere(w*.022,0,h*.79,d*.37,'brass');
  k.box(w*.34,h*.03,d*.34,0,h*.71,d*.18,'paper');
  [-.14,-.075,.075,.14].forEach(function(x){ k.cyl(w*.012,w*.015,h*.63,w*x,h*.38,d*.28,'paper',{seg:10}); });
  aw(k,0,h*.07,w*.075,h*.26,d*.22,d*.03,'woodD'); aw(k,0,h*.43,w*.07,h*.22,d*.22,d*.03,'night'); k.box(w*.18,h*.07,d*.03,0,h*.43,d*.33,'#c4bcaa');
  G.each(3,function(i){ k.box(w*(.26-i*.04),h*.022,d*.1,0,h*(.011+i*.022),d*(.44-i*.07),'#a09c92'); });
  [-1,1].forEach(function(s){ k.box(w*.025,h*.15,d*.12,s*w*.3,h*.9,-d*.2,'clay'); k.cyl(0,w*.04,h*.2,s*w*.455,h*.89,-d*.15,'#3a5a8a',{seg:8}); });
});
p('setc_gazebo','하얀 서양 정자','floor','white domed garden gazebo',[3.8,4.4,3.8],function(k,w,h,d){
  var s=d/w; k.cyl(w*.48,w*.5,h*.06,0,h*.03,0,'#d8d2c0',{seg:8,sz:s}); k.cyl(w*.4,w*.42,h*.04,0,h*.08,0,'paper',{seg:8,sz:s});
  G.each(8,function(i){ var a=(i+.5)*PI/4; k.cyl(w*.022,w*.027,h*.52,Math.cos(a)*w*.38,h*.36,Math.sin(a)*d*.38,'paper',{seg:8}); if(Math.sin(a)<.5) k.box(w*.25,h*.025,d*.03,Math.cos(a+PI/8)*w*.35,h*.24,Math.sin(a+PI/8)*d*.35,'paper',{ry:-(a+PI/8)+PI/2}); });
  k.cyl(w*.46,w*.46,h*.06,0,h*.65,0,'#d8d2c0',{seg:8,sz:s}); k.cyl(w*.3,w*.45,h*.12,0,h*.74,0,'#5a8a8a',{seg:8,sz:s}); k.cyl(w*.11,w*.3,h*.09,0,h*.845,0,'#5a8a8a',{seg:8,sz:s}); k.cyl(w*.03,w*.11,h*.04,0,h*.905,0,'#5a8a8a',{seg:8,sz:s}); k.sphere(w*.035,0,h*.955,0,'brass',{sy:h*.04/(w*.035)});
});
p('setc_shack','빈민가 판잣집','floor','crooked patched wooden slum shack',[3.6,3.2,2.4],function(k,w,h,d){
  k.box(w*.84,h*.68,d*.7,0,h*.34,-d*.08,'#7a6a52');
  G.each(10,function(i,t){ var ph=h*(.55+k.rand()*.18); k.box(w*.07,ph,d*.03,t*w*.82,ph/2,d*.29,i%3?(i%2?'wood':'#8a7a5e'):'woodD',{rz:(k.rand()-.5)*.07}); });
  k.box(w*.22,h*.45,d*.03,-w*.17,h*.225,d*.32,'night'); k.poly([[0,h*.46],[w*.17,h*.46],[w*.15,h*.14],[w*.1,h*.2],[w*.05,h*.12],[0,h*.18]],d*.03,-w*.27,0,d*.35,'#8a5a4a');
  k.box(w*.18,h*.17,d*.03,w*.2,h*.42,d*.32,'night'); G.bar(k,w*.09,h*.34,w*.31,h*.5,w*.025,d*.35,'woodL'); G.bar(k,w*.1,h*.5,w*.3,h*.36,w*.025,d*.37,'woodL');
  k.box(w*.6,h*.06,d*.96,-w*.19,h*.76,0,'#6a665e',{rz:.14}); k.box(w*.56,h*.06,d*.9,w*.2,h*.74,0,'#8a5a3a',{rz:-.2});
  k.box(w*.18,h*.03,d*.3,-w*.2,h*.82,d*.2,'#a09c92',{rz:.14}); k.box(w*.14,h*.03,d*.3,w*.2,h*.78,d*.25,'cloth',{rz:-.2});
  k.cyl(w*.035,w*.035,h*.22,w*.24,h*.87,-d*.2,'dark',{rz:-.15}); G.bar(k,w*.48,0,w*.42,h*.66,w*.03,d*.3,'woodD');
  k.box(w*.2,h*.14,d*.05,w*.28,h*.12,d*.33,'#a89878',{rz:.12});
});
p('setc_lean_tent','누더기 천막집','floor','ragged cloth lean-to shelter',[2.8,2.2,2],function(k,w,h,d){
  [-1,1].forEach(function(s){ k.cyl(w*.02,w*.025,h*(s<0?.98:.78),s*w*.44,h*(s<0?.49:.39),d*.3,'woodD'); k.cyl(w*.02,w*.025,h*.55,s*w*.42,h*.275,-d*.4,'woodD'); });
  k.poly([[-w*.49,h*.99],[w*.49,h*.77],[w*.49,h*.7],[w*.3,h*.74],[w*.18,h*.66],[0,h*.8],[-w*.25,h*.8],[-w*.35,h*.78],[-w*.49,h*.9]],d*.7,0,0,d*.02,'#8a7a62');
  k.box(w*.82,h*.58,d*.05,0,h*.3,-d*.42,'#6a5a4a'); k.box(w*.22,h*.2,d*.03,-w*.2,h*.38,-d*.38,'cloth',{rz:.2}); k.box(w*.18,h*.16,d*.03,w*.18,h*.22,-d*.38,'#a89878',{rz:-.15});
  k.box(w*.5,h*.07,d*.5,-w*.05,h*.035,0,'#a89060'); k.box(w*.28,h*.09,d*.3,-w*.12,h*.11,0,'#8a5a4a'); k.box(w*.16,h*.18,d*.2,w*.3,h*.09,d*.1,'wood');
});
p('setc_clothesline','빨랫줄 널린 옷','floor','laundry line with ragged clothes on poles',[3.6,2.6,.4],function(k,w,h,d){
  [-1,1].forEach(function(s){ k.cyl(w*.014,w*.018,h,s*w*.48,h/2,0,'woodD'); k.box(w*.05,h*.03,d,s*w*.47,h*.015,0,'woodD'); }); k.box(w*.97,h*.008,d*.05,0,h*.92,0,'dark');
  ['paper','#8a5a4a','cloth','#a89878','#5a6a7a'].forEach(function(c,i){ var x=w*(-.34+i*.17), ph=h*(.24+k.rand()*.22); k.poly([[-w*.062,0],[w*.062,0],[w*.05,-ph],[w*.01,-ph*.82],[-w*.055,-ph*.95]],d*.08,x,h*.915,(i%2?1:-1)*d*.05,c); k.box(w*.012,h*.04,d*.2,x-w*.03,h*.92,0,'wood'); });
});
p('setc_junk_pile','잡동사니 쓰레기 더미','floor','heap of broken planks pots and rags',[1.9,1,1.2],function(k,w,h,d){
  k.sphere(w*.34,0,h*.22,-d*.1,'#6a5a4a',{sy:h*.22/(w*.34),sz:d*.35/(w*.34),seg:8});
  G.each(6,function(i){ bar(k,w*(-.4+i*.1),h*.05,w*(-.2+i*.1+(i%2?.15:-.15)),h*(.55+k.rand()*.4),Math.min(w*.045,h*.09),d*(k.rand()-.5)*.6,d*.08,i%2?'wood':'woodD'); });
  k.torus(Math.min(w*.16,h*.35),Math.min(w*.025,d*.06),w*.28,Math.min(w*.16,h*.35),d*.36,'woodD'); k.cyl(w*.09,w*.07,h*.28,-w*.34,h*.14,d*.28,'clay',{sz:Math.min(1,d*.15/(w*.09))}); k.box(Math.min(w*.22,d*.4),h*.2,d*.24,-w*.05,h*.12,d*.32,'#a89878',{rz:.3,ry:.4}); k.box(Math.min(w*.18,d*.35),h*.07,d*.2,w*.08,h*.45,d*.15,'#8a5a4a',{rz:-.35});
});

// ───── 바닥 (앞·가운데·뒤 세 장을 이어 깐다)
function floorSet(key,name,desc,a,b,gap,jitterC){
  [['n','앞',4.6,3,.06,6],['m','가운데',7.8,3,.054,9],['f','뒤',11,3.4,.048,12]].forEach(function(q){
    p(key+'_'+q[0],name+' '+q[1],'floor',desc,[q[2],q[4],q[3]],function(k,w,h,d){
      var c=q[5], r=4; k.box(w,h*.4,d,0,h*.2,0,gap);
      for(var i=0;i<c;i++) for(var j=0;j<r;j++){ var o=jitterC?(j%2?.04:-.04):0, cw=w/c; k.box(cw*(jitterC?.9:.985),h*.3,d/r*(jitterC?.88:.985),-w/2+cw*(i+.5+o),h*.55,-d/2+d/r*(j+.5),(i+j)%2?a:b,{edge:false}); } });
  });
}
floorSet('setc_flag','돌바닥 판석','flagstone floor patch','#8b877f','#7a766e','#4a463e',true);
floorSet('setc_marble','대리석 무늬 바닥','polished marble checker floor patch','#e8e2d4','#a8a0a8','#c4bcaa',false);

// ───── 벽
p('setc_wall_stone','석조 성벽 안쪽','back','thin ashlar stone interior wall',[3.4,4,.05],function(k,w,h,d){
  k.box(w,h,d*.4,0,h/2,-d*.3,'#5a564e'); var r=9; for(var j=0;j<r;j++){ var c=4; for(var i=0;i<c;i++){ var cw=w/c, x0=-w/2+cw*i+(j%2?cw*.5:0), wd=cw*.95; if(j%2&&i===c-1){ wd=cw*.45; k.box(wd,h/r*.9,d*.3,-w/2+cw*.24,h*(j+.5)/r,0,'#8b877f',{edge:false}); } k.box(wd,h/r*.9,d*.3,x0+wd/2,h*(j+.5)/r,0,(i*5+j*3)%7<3?'#7a766e':'#8b877f',{edge:false}); } }
});
p('setc_wall_palace','왕궁 금장 벽','back','ivory palace wall with gold pilasters',[3.4,5,.06],function(k,w,h,d){
  k.box(w,h,d*.4,0,h/2,-d*.3,'#e4d8bc'); k.box(w,h*.2,d*.3,0,h*.1,0,'#8a2a32'); k.box(w,h*.018,d*.5,0,h*.21,d*.1,'brass'); k.box(w,h*.05,d*.5,0,h*.935,d*.1,'paper'); k.box(w,h*.012,d*.6,0,h*.895,d*.15,'brass'); k.box(w,h*.02,d*.5,0,h*.99,d*.1,'brass');
  [-1,1].forEach(function(s){ k.box(w*.09,h*.68,d*.4,s*w*.45,h*.55,d*.05,'paper'); k.box(w*.13,h*.035,d*.5,s*w*.435,h*.875,d*.1,'brass'); k.box(w*.13,h*.03,d*.5,s*w*.435,h*.235,d*.1,'brass'); });
  [[.55,.52],[.1,.12]].forEach(function(q){ [-1,1].forEach(function(s){ k.box(w*.012,h*q[1],d*.2,s*w*.28,h*q[0],d*.2,'brass'); k.box(w*.56,h*.008,d*.2,0,h*q[0]+s*h*q[1]/2,d*.2,'brass'); }); });
});
p('setc_wall_plank','나무 판자 벽','back','rustic plank wall with timber beams',[3.4,3.6,.06],function(k,w,h,d){
  k.box(w,h,d*.4,0,h/2,-d*.3,'#4a3422'); G.each(10,function(i,t){ k.box(w*.092,h*.98,d*.3,t*w,h/2,0,i%3?'#8a6844':'#7a5a3a'); });
  [.03,.34,.94].forEach(function(y){ k.box(w,h*.05,d*.4,0,h*y,d*.2,'woodD'); }); k.box(w*.06,h,d*.5,-w*.47,h/2,d*.2,'woodD');
});
p('setc_wall_timber','회벽 목골 벽','back','white plaster wall with timber framing',[3.4,3.2,.06],function(k,w,h,d){
  k.box(w,h,d*.4,0,h/2,-d*.3,'#e4dcc4'); k.box(w,h*.28,d*.3,0,h*.14,0,'wood'); G.each(8,function(i,t){ k.box(w*.012,h*.26,d*.2,t*w,h*.14,d*.2,'woodD'); });
  [.285,.97].forEach(function(y){ k.box(w,h*.045,d*.45,0,h*y,d*.15,'woodD'); }); [-.47,0,.47].forEach(function(x){ k.box(w*.04,h*.69,d*.3,w*x,h*.63,0,'woodD'); });
  [-1,1].forEach(function(s){ bar(k,s*w*.45,h*.32,s*w*.28,h*.94,w*.025,d*.2,d*.4,'woodD'); });
});

// ───── 궁전·저택
p('setc_drape_window','커튼 드리운 아치 창','back','tall palace window with red drapes',[2.2,4,.2],function(k,w,h,d){
  aw(k,0,h*.08,w*.74,h*.86,-d*.42,d*.1,'brass'); aw(k,0,h*.1,w*.66,h*.81,-d*.3,d*.1,'#a8cce4');
  [-1,0,1].forEach(function(s){ k.box(w*.018,h*(s?.64:.8),d*.08,s*w*.17,h*(s?.43:.5),-d*.18,'paper'); }); [.28,.48,.68].forEach(function(y){ k.box(w*.66,h*.01,d*.08,0,h*y,-d*.18,'paper'); });
  k.box(w*.8,h*.035,d*.6,0,h*.08,-d*.1,'paper');
  [-1,1].forEach(function(s){ k.poly([[s*w*.48,h*.94],[s*w*.13,h*.94],[s*w*.23,h*.7],[s*w*.39,h*.47],[s*w*.3,h*.2],[s*w*.27,0],[s*w*.49,0]],d*.35,0,0,d*.08,'#9a2a32'); k.box(w*.13,h*.022,d*.1,s*w*.43,h*.47,d*.34,'brass'); });
  k.box(w,h*.04,d*.8,0,h*.97,d*.05,'brass'); G.each(5,function(i,t){ k.poly([[-w*.09,0],[w*.09,0],[0,-h*.075]],d*.2,t*w*.74,h*.952,d*.35,'#9a2a32'); });
});
p('setc_portrait','귀족 초상화','back','large gilded noble portrait painting',[1.3,1.7,.1],function(k,w,h,d){
  k.box(w,h,d*.5,0,h/2,-d*.25,'brass'); k.box(w*.8,h*.84,d*.2,0,h/2,d*.1,'#3a4a42'); k.poly([[-w*.32,0],[w*.32,0],[w*.22,h*.28],[-w*.22,h*.28]],d*.1,0,h*.08,d*.23,'#7a2a32'); k.sphere(w*.15,0,h*.55,d*.2,'#e4c4a4',{sy:h*.13/(w*.15),sz:d*.25/(w*.15)}); k.poly([[-w*.18,-h*.1],[-w*.2,h*.08],[0,h*.17],[w*.2,h*.08],[w*.18,-h*.1],[w*.1,h*.06],[-w*.1,h*.06]],d*.08,0,h*.56,d*.3,'woodD'); k.poly([[-w*.08,0],[w*.08,0],[0,-h*.1]],d*.05,0,h*.39,d*.32,'paper');
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ k.sphere(w*.07,q[0]*w*.43,h/2+q[1]*h*.44,0,'brass',{sz:d*.3/(w*.07)}); });
});
p('setc_candelabra','대형 장식 촛대','floor','tall golden floor candelabrum',[.8,2,.4],function(k,w,h,d){
  k.cyl(w*.2,w*.28,h*.04,0,h*.02,0,'brass',{sz:d/w}); k.cyl(w*.035,w*.05,h*.78,0,h*.43,0,'brass'); [.2,.55].forEach(function(y){ k.sphere(w*.08,0,h*y,0,'brass'); });
  k.torus(w*.38,w*.025,0,h*.82,0,'brass',{arc:PI,rz:PI,sy:h*.13/(w*.38)}); k.torus(w*.2,w*.022,0,h*.82,0,'brass',{arc:PI,rz:PI,sy:h*.07/(w*.2)});
  [-.38,-.2,0,.2,.38].forEach(function(x){ var y=h*(x?.82:.84); k.cyl(w*.065,w*.04,h*.02,w*x,y,0,'brass'); k.cyl(w*.03,w*.03,h*.09,w*x,y+h*.055,0,'paper'); flame(k,w*x,y+h*.1,h*.06); }); k.light(0,h*.9,d,.7,5);
});
p('setc_banquet_table','연회용 긴 식탁','floor','long banquet table with feast and chairs',[2.8,1.5,6],function(k,w,h,d){
  var th=h*.53; k.box(w*.52,h*.04,d*.98,0,th,0,'paper'); [-1,1].forEach(function(s){ k.box(w*.02,h*.2,d*.98,s*w*.265,th-h*.1,0,'#e4dcd0'); }); k.box(w*.52,h*.2,d*.02,0,th-h*.1,d*.485,'#e4dcd0'); k.box(w*.14,h*.012,d,0,th+h*.026,0,'red');
  [-.4,.4].forEach(function(z){ k.box(w*.3,th-h*.05,d*.04,0,(th-h*.05)/2,d*z,'woodD'); });
  G.each(5,function(i,t){ var z=t*d*.9; [-1,1].forEach(function(s){ var x=s*w*.39; k.box(w*.18,h*.05,d*.1,x,h*.33,z,'#8a2a32'); k.box(w*.04,h*.62,d*.1,s*w*.48,h*.66,z,'woodD'); k.box(w*.15,h*.3,d*.06,x,h*.15,z,'woodD'); k.cyl(w*.07,w*.06,h*.012,s*w*.17,th+h*.04,z,'metal'); });
    if(i%2){ k.cyl(w*.012,w*.04,h*.14,0,th+h*.1,z,'brass'); k.cyl(w*.07,w*.02,h*.03,0,th+h*.18,z,'brass'); [-1,0,1].forEach(function(c){ flame(k,c*w*.05,th+h*.2,h*.07,z); }); }
    else { k.cyl(w*.1,w*.08,h*.02,0,th+h*.045,z,'brass'); k.sphere(w*.065,0,th+h*.09,z,i===2?'clay':'#c4742a',{sy:.7,seg:8}); k.sphere(w*.03,w*.07,th+h*.08,z+d*.03,'red',{seg:6}); } });
  k.light(0,h*.95,0,.6,6);
});
p('setc_rococo_sofa','귀족풍 벨벳 소파','floor','ornate velvet sofa with gold trim',[2.2,1.3,.9],function(k,w,h,d){
  k.box(w*.86,h*.2,d*.8,0,h*.27,0,'brass'); k.box(w*.84,h*.12,d*.78,0,h*.43,d*.03,'#9a2a42');
  k.poly([[-w*.43,0],[w*.43,0],[w*.43,h*.3],[w*.28,h*.34],[w*.14,h*.3],[0,h*.5],[-w*.14,h*.3],[-w*.28,h*.34],[-w*.43,h*.3]],d*.18,0,h*.48,-d*.32,'#9a2a42'); k.sphere(w*.04,0,h*.95,-d*.3,'brass',{sy:h*.05/(w*.04)});
  [-1,0,1].forEach(function(s){ k.sphere(w*.015,s*w*.24,h*.66,-d*.21,'brass'); });
  [-1,1].forEach(function(s){ k.box(w*.08,h*.3,d*.76,s*w*.45,h*.48,0,'#7a1a32'); k.cyl(w*.06,w*.06,d*.84,s*w*.45,h*.64,0,'brass',{rx:PI/2}); [-1,1].forEach(function(t){ k.cyl(w*.025,w*.012,h*.2,s*w*.38,h*.1,t*d*.3,'brass'); }); });
});
p('setc_tea_table','홍차 티테이블','floor','small round table with tea set',[1,1,1],function(k,w,h,d){
  var s=d/w; k.cyl(w*.5,w*.5,h*.06,0,h*.66,0,'paper',{seg:20,sz:s}); k.cyl(w*.05,w*.08,h*.6,0,h*.33,0,'brass'); k.cyl(w*.28,w*.32,h*.05,0,h*.025,0,'brass',{sz:s});
  k.sphere(w*.13,-w*.1,h*.79,0,'#d8e4f0',{sy:h*.1/(w*.13)}); k.cyl(w*.015,w*.03,h*.14,-w*.26,h*.82,0,'#d8e4f0',{rz:.8}); k.sphere(w*.03,-w*.1,h*.92,0,'brass'); k.torus(w*.06,w*.015,w*.05,h*.8,0,'#d8e4f0');
  [[.25,.2],[.15,-.25]].forEach(function(q){ k.cyl(w*.1,w*.08,h*.012,w*q[0],h*.7,d*q[1],'paper'); k.cyl(w*.06,w*.04,h*.07,w*q[0],h*.74,d*q[1],'pale'); });
});

p('setc_red_carpet','금테 붉은 카펫','floor','thick red carpet runner with gold border',[2,.09,6],function(k,w,h,d){ k.box(w,h*.75,d,0,h*.375,0,'#a8222e'); [-1,1].forEach(function(s){ k.box(w*.05,h*.2,d*.98,s*w*.4,h*.8,0,'brass'); k.box(w*.025,h*.2,d*.98,s*w*.32,h*.8,0,'brass'); }); });

// ───── 감옥
p('setc_straw_bed','감옥 짚자리','floor','prison straw pallet with ragged blanket',[1.9,.45,1],function(k,w,h,d){
  k.box(w*.98,h*.16,d*.92,0,h*.08,0,'woodD'); k.box(w*.9,h*.3,d*.82,0,h*.3,0,'#c4a85a'); k.box(w*.4,h*.14,d*.86,w*.2,h*.5,0,'#6a5a4a',{ry:.08}); k.sphere(w*.12,-w*.32,h*.55,0,'#a89878',{sy:h*.28/(w*.12),sz:d*.3/(w*.12),seg:8});
  G.each(14,function(i){ k.box(Math.min(w*.16,d*.3),h*.05,d*.025,w*(k.rand()-.5)*.8,h*(.4+k.rand()*.4),d*(k.rand()-.5)*.8,'#d8bc6a',{ry:k.rand()*3,rz:(k.rand()-.5)*.5}); });
});
p('setc_barred_window','감옥 쇠창살 창','back','small high barred dungeon window',[1,.8,.2],function(k,w,h,d){
  k.box(w,h,d*.3,0,h/2,-d*.35,'#6a665e'); k.box(w*.74,h*.68,d*.15,0,h*.5,-d*.12,'#bcd4ec',{glow:true}); G.each(4,function(i,t){ k.cyl(w*.025,w*.025,h*.74,t*w*.76,h*.5,d*.15,'dark',{seg:6}); }); k.box(w*.8,h*.05,d*.15,0,h*.5,d*.18,'dark'); [.08,.92].forEach(function(y){ k.box(w,h*.16,d*.5,0,h*y,d*.02,'stone'); }); [-1,1].forEach(function(s){ k.box(w*.13,h*.7,d*.4,s*w*.435,h*.5,0,'stone'); });
});

// ───── 주점·여관
p('setc_bar_counter','주점 바 카운터','floor','long tavern bar counter with mugs and taps',[3.4,1.5,.8],function(k,w,h,d){
  var ch=h*.72, u=Math.min(w,d*4.25); k.box(w*.96,ch*.9,d*.7,0,ch*.45,0,'woodD'); G.each(6,function(i,t){ k.box(w*.12,ch*.68,d*.05,t*w*.94,ch*.47,d*.37,'wood'); k.box(w*.012,ch*.8,d*.06,t*w*.94+w*.078,ch*.46,d*.38,'woodL'); });
  k.box(w,ch*.1,d,0,ch*.95,0,'woodL'); k.box(w*.97,h*.02,d*.08,0,h*.12,d*.46,'brass'); k.surf(0,ch,0,w*.46,d*.4);
  [-.38,-.3,.08].forEach(function(x){ k.cyl(u*.028,u*.025,h*.12,w*x,ch+h*.06,d*.15,'wood'); k.cyl(u*.03,u*.03,h*.025,w*x,ch+h*.13,d*.15,'paper'); k.torus(h*.035,h*.01,w*x+u*.034,ch+h*.06,d*.15,'woodD'); });
  barrelAt(k,w*.33,ch,u*.08,h*.2,-d*.1); [-.04,.03].forEach(function(x){ bottle(k,w*(x-.12),ch,u*.016,h*.25,-d*.2,'#3a6a4a'); });
  k.cyl(w*.012,w*.012,h*.18,w*.21,ch+h*.09,0,'brass'); k.box(w*.07,h*.03,d*.1,w*.21,ch+h*.17,d*.05,'brass');
});
p('setc_keg_rack','술통 거치대','back','stacked ale kegs on wooden rack',[2.6,2.2,.8],function(k,w,h,d){
  [-.48,0,.48].forEach(function(x){ k.box(w*.04,h,d*.9,w*x,h/2,-d*.04,'woodD'); }); [.03,.36,.69].forEach(function(y){ k.box(w,h*.035,d*.95,0,h*y,0,'woodD'); });
  [.055,.385,.715].forEach(function(y){ [-.24,.24].forEach(function(x){ var r=Math.min(w*.17,h*.13), cy=h*y+r; k.cyl(r,r,d*.84,w*x,cy,-d*.03,'wood',{rx:PI/2,seg:14}); k.torus(r*.92,r*.07,w*x,cy,d*.39,'dark'); k.cyl(r*.7,r*.7,d*.02,w*x,cy,d*.4,'woodL',{rx:PI/2}); k.cyl(r*.1,r*.1,d*.1,w*x,cy-r*.45,d*.44,'brass',{rx:PI/2}); }); });
});
p('setc_bottle_shelf','술병 진열 선반','back','tavern shelf with bottles and mugs',[2.6,2,.35],function(k,w,h,d){
  var u=Math.min(w,d*7.4); k.box(w,h*.97,d*.1,0,h*.5,-d*.45,'#4a3422'); [-.48,.48].forEach(function(x){ k.box(w*.04,h,d,w*x,h/2,0,'woodD'); });
  [.03,.35,.67,.97].forEach(function(y){ k.box(w,h*.035,d,0,h*y,0,'woodD'); });
  [.05,.37,.69].forEach(function(y,j){ G.each(9,function(i,t){ var x=t*w*.88; if((i+j)%4===3){ k.cyl(u*.032,u*.028,h*.12,x,h*y+h*.06,0,'woodL'); k.cyl(u*.034,u*.034,h*.02,x,h*y+h*.1,0,'metal'); } else bottle(k,x,h*y,u*.028,h*(.18+((i*3+j)%3)*.035),0,['#3a6a4a','#7a3a2a','#c4a05a','#3a5a8a'][(i+j*2)%4]); }); });
});
p('setc_tavern_table','주점 원탁과 의자','floor','round tavern table with stools and ale mugs',[2.2,1.1,1.6],function(k,w,h,d){
  var th=h*.7, u=Math.min(w,d*1.375); k.cyl(w*.28,w*.28,h*.08,0,th,0,'wood',{seg:16,sz:d*.38/(w*.28)}); k.cyl(w*.06,w*.08,th,0,th/2,0,'woodD'); k.box(w*.34,h*.06,d*.3,0,h*.03,0,'woodD');
  [[-.4,.1],[.4,.1],[0,-.37]].forEach(function(q){ var x=w*q[0], z=d*q[1]; k.cyl(u*.1,u*.1,h*.08,x,h*.44,z,'woodL'); k.cyl(u*.05,u*.07,h*.42,x,h*.21,z,'woodD',{seg:6}); });
  [[-.13,.1],[.14,.05],[.02,-.15]].forEach(function(q){ k.cyl(w*.035,w*.03,h*.2,w*q[0],th+h*.14,d*q[1],'woodL'); k.cyl(w*.037,w*.037,h*.04,w*q[0],th+h*.25,d*q[1],'paper'); });
  k.cyl(w*.1,w*.08,h*.025,0,th+h*.055,d*.2,'metal'); k.sphere(w*.055,0,th+h*.1,d*.2,'clay',{sy:.7,seg:8});
});
p('setc_inn_bed','여관 나무 침대','floor','wooden frame bed with quilt',[1.5,1.2,2.2],function(k,w,h,d){
  [-1,1].forEach(function(s){ k.box(w*.09,h,d*.06,s*w*.455,h/2,-d*.47,'woodD'); k.sphere(w*.05,s*w*.45,h*.97,-d*.47,'woodD',{sy:h*.03/(w*.05)}); k.box(w*.09,h*.6,d*.06,s*w*.455,h*.3,d*.47,'woodD'); k.box(w*.06,h*.18,d*.9,s*w*.46,h*.27,0,'wood'); });
  k.box(w*.86,h*.46,d*.04,0,h*.6,-d*.47,'wood'); k.box(w*.86,h*.3,d*.03,0,h*.33,d*.47,'wood'); k.box(w*.88,h*.18,d*.9,0,h*.38,0,'paper');
  k.box(w*.94,h*.14,d*.6,0,h*.47,d*.15,'#7a3a3a'); k.box(w*.95,h*.03,d*.1,0,h*.55,-d*.13,'pale'); [0,.17,.34].forEach(function(z){ k.box(w*.945,h*.012,d*.03,0,h*.545,d*z,'#c4a05a'); });
  k.box(w*.6,h*.12,d*.18,0,h*.53,-d*.32,'#f4f0e4',{rx:.2});
});
p('setc_night_stand','촛불 협탁','floor','bedside stool table with candle',[.6,1.1,.5],function(k,w,h,d){
  var th=h*.58, u=Math.min(w,d*1.2); k.box(w,h*.07,d,0,th,0,'wood'); G.legs(k,w*.9,th,d*.9,w*.09,'woodD'); k.box(w*.8,h*.05,d*.8,0,h*.22,0,'woodD');
  k.cyl(u*.2,u*.18,h*.03,-w*.15,th+h*.05,0,'brass'); k.cyl(u*.06,u*.07,h*.22,-w*.15,th+h*.175,0,'paper'); flame(k,-w*.15,th+h*.29,h*.12); k.cyl(u*.13,u*.1,h*.12,w*.22,th+h*.095,0,'clay'); k.light(-w*.15,h*.98,d*.3,.7,4);
});

// ───── 길드·상점
p('setc_trophy_head','마수 머리 박제','back','horned monster head wall trophy',[1.2,1.1,.4],function(k,w,h,d){
  var u=Math.min(w,d*3); k.poly([[-w*.3,h*.1],[w*.3,h*.1],[w*.34,-h*.18],[0,-h*.42],[-w*.34,-h*.18]],d*.15,0,h*.43,-d*.4,'woodD');
  k.sphere(w*.2,0,h*.5,-d*.1,'#6a5a4a',{sy:h*.22/(w*.2),sz:Math.min(1,d*.38/(w*.2)),seg:10}); k.box(w*.2,h*.2,d*.5,0,h*.36,d*.18,'#7a6a56'); k.box(w*.14,h*.05,d*.1,0,h*.4,d*.45,'dark');
  [-1,1].forEach(function(s){ k.poly([[s*w*.12,h*.58],[s*w*.34,h*.7],[s*w*.49,h],[s*w*.38,h*.82],[s*w*.22,h*.76],[s*w*.07,h*.68]],d*.12,0,0,-d*.1,'paper'); k.sphere(u*.03,s*w*.09,h*.55,d*.17,'#ffb03a',{glow:true}); k.cyl(u*.022,0,h*.1,s*w*.06,h*.22,d*.38,'paper',{seg:6}); });
  k.box(w*.04,h*.05,d*.05,0,h*.025,-d*.4,'brass');
});
p('setc_weapon_wall','무기 진열 벽','back','wall display of swords axes spears shields',[2.8,2.2,.2],function(k,w,h,d){
  k.box(w,h*.96,d*.2,0,h*.5,-d*.4,'#5a422c'); [.04,.96].forEach(function(y){ k.box(w,h*.05,d*.5,0,h*y,-d*.2,'woodD'); }); k.box(w,h*.025,d*.5,0,h*.62,-d*.2,'woodD');
  [-.42,-.33,-.24].forEach(function(x){ k.box(w*.028,h*.5,d*.15,w*x,h*.45,0,'metal'); k.cyl(0,Math.min(w*.022,d*.3),h*.06,w*x,h*.17,0,'metal',{seg:4,rx:PI}); k.box(w*.075,h*.025,d*.25,w*x,h*.71,0,'brass'); k.box(w*.02,h*.13,d*.2,w*x,h*.785,0,'dark'); });
  [-.08,.08].forEach(function(x,i){ var cy=h*(i?.42:.75); k.cyl(w*.07,w*.07,d*.25,w*x,cy,0,i?'#3a5a8a':'red',{rx:PI/2,sz:h*.15/(w*.07),seg:12}); k.torus(w*.068,Math.min(w*.008,d*.1),w*x,cy,d*.16,'metal',{sy:h*.146/(w*.068)}); k.sphere(w*.02,w*x,cy,d*.2,'brass',{sz:d*.25/(w*.02)}); });
  [.24,.34].forEach(function(x){ k.box(w*.018,h*.78,d*.15,w*x,h*.45,0,'woodL'); k.poly([[0,-h*.09],[w*.07,-h*.13],[w*.085,0],[w*.07,h*.13],[0,h*.08]],d*.15,w*x,h*.7,d*.1,'metal'); });
  k.box(w*.015,h*.82,d*.15,w*.45,h*.47,0,'woodD'); k.poly([[-w*.03,0],[0,h*.12],[w*.03,0],[0,-h*.03]],d*.15,w*.45,h*.84,0,'metal');
});
p('setc_armor_stand','가죽 갑옷 거치대','floor','leather armor and helmet on wooden stand',[.9,1.8,.6],function(k,w,h,d){
  k.box(w*.6,h*.04,d*.8,0,h*.02,0,'woodD'); k.box(w*.09,h*.68,d*.12,0,h*.36,0,'woodD');
  k.poly([[-w*.24,0],[w*.24,0],[w*.36,h*.28],[w*.16,h*.32],[0,h*.27],[-w*.16,h*.32],[-w*.36,h*.28]],d*.45,0,h*.46,0,'#8a5a3a');
  k.box(w*.5,h*.045,d*.5,0,h*.49,0,'dark'); k.box(w*.1,h*.04,d*.04,0,h*.49,d*.27,'brass');
  [-1,1].forEach(function(s){ k.sphere(w*.14,s*w*.34,h*.75,0,'metal',{sy:h*.06/(w*.14),sz:Math.min(1,d*.35/(w*.14)),seg:10}); k.box(w*.18,h*.13,d*.1,s*w*.13,h*.39,d*.2,'#6a4228',{rz:s*.1}); });
  k.sphere(w*.2,0,h*.89,0,'metal',{sy:h*.1/(w*.2),sz:Math.min(1,d*.35/(w*.2)),seg:10}); k.box(w*.28,h*.022,d*.1,0,h*.88,d*.31,'night'); k.box(w*.04,h*.1,d*.08,0,h*.86,d*.34,'brass');
});
p('setc_quench_trough','담금질 물통과 숫돌','floor','smithy water trough and grindstone wheel',[1.9,1.1,.8],function(k,w,h,d){
  k.box(w*.52,h*.46,d*.7,-w*.23,h*.23,0,'wood'); k.box(w*.46,h*.02,d*.56,-w*.23,h*.47,0,'#4a6a7a'); [-.44,-.02].forEach(function(x){ k.box(w*.03,h*.5,d*.76,w*x,h*.25,0,'dark'); });
  G.bar(k,-w*.36,h*.45,-w*.16,h*.88,w*.022,d*.1,'metal');
  var r=Math.min(w*.18,h*.36); k.cyl(r,r,d*.22,w*.27,h*.62,0,'stone',{rx:PI/2,seg:20}); k.cyl(r*.15,r*.15,d*.7,w*.27,h*.62,0,'dark',{rx:PI/2});
  [-1,1].forEach(function(s){ [-1,1].forEach(function(t){ G.bar(k,w*.27+s*w*.2,0,w*.27,h*.62,w*.03,t*d*.28,'woodD'); }); }); G.bar(k,w*.27,h*.62,w*.46,h*.8,w*.018,d*.38,'dark'); k.box(w*.04,h*.2,d*.08,w*.46,h*.89,d*.38,'woodL');
});
p('setc_magic_shelf','마도구 진열장','back','shelves of glowing orbs wands and artifacts',[2.2,2.4,.4],function(k,w,h,d){
  var u=Math.min(w,h*.92,d*5.5); k.box(w*.96,h*.88,d*.1,0,h*.45,-d*.45,'#3a2a42'); [-.47,.47].forEach(function(x){ k.box(w*.06,h*.9,d,w*x,h*.45,0,'#5a3a5a'); });
  [.03,.25,.47,.69,.9].forEach(function(y){ k.box(w,h*.028,d,0,h*y,0,'#5a3a5a'); }); k.poly([[-w*.5,0],[w*.5,0],[0,h*.085]],d*.5,0,h*.914,0,'#5a3a5a'); k.sphere(u*.035,0,h*.945,d*.28,'#8ae4ff',{glow:true});
  [-.3,0,.3].forEach(function(x,i){ k.cyl(u*.05,u*.07,h*.035,w*x,h*.73,0,'brass'); k.sphere(u*.075,w*x,h*.73+u*.075,0,['#8ae4ff','#d48aff','#8affb4'][i],{glow:true}); });
  G.each(5,function(i,t){ G.bar(k,t*w*.76-w*.04,h*.485,t*w*.76+w*.05,h*(.62+(i%2)*.03),u*.016,0,i%2?'woodL':'brass'); k.sphere(u*.022,t*w*.76+w*.05,h*(.63+(i%2)*.03),0,i%2?'#ff8a8a':'#8ae4ff',{glow:true}); });
  [-.3,.3].forEach(function(x){ k.torus(u*.08,u*.014,w*x,h*.36,0,'brass'); k.sphere(u*.035,w*x,h*.36,0,'#ffd878',{glow:true}); });
  k.poly([[0,h*.1],[w*.06,h*.04],[w*.035,0],[-w*.035,0],[-w*.06,h*.04]],d*.4,0,h*.265,0,'#8ae4ff',{glow:true});
  [-.28,-.06,.2].forEach(function(x,i){ k.box(w*.18,h*(.09+i*.025),d*.6,w*x,h*(.09+i*.025)/2+h*.045,0,['#7a2a32','#2a4a6a','#4a6a3a'][i]); k.box(w*.03,h*.03,d*.04,w*x,h*.09,d*.32,'brass'); });
});
p('setc_magic_lamps','떠다니는 마법등','air','floating magic crystal lanterns',[2.4,1.2,.8],function(k,w,h,d){
  [[-.4,.45,'#8ae4ff'],[-.16,.75,'#ffd878'],[.1,.28,'#d48aff'],[.38,.62,'#8affb4']].forEach(function(q){ var x=w*q[0], y=h*q[1], s=Math.min(w*.07,h*.18);
    k.poly([[0,s*1.4],[s,0],[0,-s*1.4],[-s,0]],s,x,y,0,q[2],{glow:true}); k.torus(s*1.25,s*.12,x,y,0,'brass',{rx:1.2}); k.sphere(s*.25,x,y+s*1.6,0,'brass'); });
  G.each(8,function(i){ k.sphere(w*.01,w*(k.rand()-.5)*.95,h*k.rand(),d*(k.rand()-.5)*.8,'#fff4c0',{glow:true,edge:false}); }); k.light(0,h*.4,0,.7,5);
});
p('setc_artifact_table','마도구 전시대','floor','velvet display table with magic artifacts',[1.6,1.5,.8],function(k,w,h,d){
  var th=h*.55, u=Math.min(w,h*1.05,d*2); k.box(w,h*.06,d,0,th,0,'#5a3a6a'); k.box(w*.98,h*.2,d*.96,0,th-h*.13,0,'#4a2a5a'); k.box(w*.99,h*.025,d*.98,0,th-h*.22,0,'brass'); G.legs(k,w*.9,th-h*.2,d*.85,w*.06,'woodD'); k.surf(0,th+h*.03,0,w*.45,d*.45);
  k.cyl(u*.09,u*.12,h*.07,0,th+h*.065,0,'brass'); k.sphere(u*.15,0,th+h*.1+u*.15,0,'#8ae4ff',{glow:true});
  k.cyl(u*.07,u*.09,h*.04,-w*.33,th+h*.05,0,'woodD'); k.cyl(0,u*.06,h*.2,-w*.33,th+h*.17,0,'#d48aff',{seg:5,glow:true}); k.cyl(u*.05,0,h*.08,-w*.33,th+h*.31,0,'#d48aff',{seg:5});
  k.box(w*.2,h*.1,d*.3,w*.32,th+h*.08,0,'#7a2a32'); k.torus(u*.08,u*.014,w*.32,th+h*.25,0,'brass'); k.torus(u*.08,u*.01,w*.32,th+h*.25,0,'brass',{ry:1.2}); k.sphere(u*.025,w*.32,th+h*.25,0,'#ff8a8a',{glow:true}); k.light(0,h*.9,d*.5,.5,4);
});
p('setc_potion_display','포션 계단 진열대','floor','tiered stand full of colorful potion bottles',[1.8,1.5,.9],function(k,w,h,d){
  [[.28,.3],[.5,0],[.72,-.3]].forEach(function(q,j){ k.box(w,h*q[0],d*.32,0,h*q[0]/2,d*q[1],j%2?'wood':'woodD'); k.surf(0,h*q[0],d*q[1],w/2,d*.15);
    G.each(6,function(i,t){ var x=t*w*.9, c=['#e4485a','#4a8ae4','#58c46a','#c46ae4','#f4b43a'][(i+j*2)%5], y=h*q[0], z=d*q[1];
      if((i+j)%2){ var r=Math.min(w*.055,d*.12,h*.07); k.sphere(r,x,y+r*.9,z,c,{seg:8}); k.cyl(r*.3,r*.3,h*.08,x,y+r*1.8+h*.025,z,'#c8e4ec',{seg:6}); k.cyl(r*.4,r*.4,h*.025,x,y+r*1.8+h*.075,z,'woodL',{seg:6}); }
      else bottle(k,x,y,Math.min(w*.038,d*.12),h*.25,z,c); }); });
});
p('setc_hanging_herbs','매달아 말린 약초','air','bundles of dried herbs hanging from a rod',[2.4,.9,.3],function(k,w,h,d){
  k.cyl(h*.035,h*.035,w,0,h*.95,0,'woodD',{rz:PI/2});
  G.each(7,function(i,t){ var x=t*w*.9, len=h*(.55+k.rand()*.35); k.box(w*.006,h*.2,d*.1,x,h*.86,0,'dark'); k.poly([[-w*.012,0],[w*.012,0],[w*.058,-len*.7],[w*.025,-len*.62],[0,-len*.82],[-w*.03,-len*.65],[-w*.055,-len*.72]],d*.5,x,h*.8,0,['green','#8a8a4a','#7a5a8a','#4a6a3a'][i%4]); k.box(w*.034,h*.05,d*.6,x,h*.75,0,'clay'); });
});
p('setc_rug_stall','천막 노점 좌판','floor','open air stall with striped canopy and goods',[3,2.5,1.6],function(k,w,h,d){
  [-1,1].forEach(function(s){ k.cyl(w*.016,w*.016,h*.9,s*w*.46,h*.45,-d*.4,'woodD'); k.cyl(w*.016,w*.016,h*.74,s*w*.46,h*.37,d*.4,'woodD'); });
  G.each(8,function(i,t){ var x=t*w*.995; k.box(w*.124,h*.025,d*.98,x,h*.83,0,i%2?'paper':'#3a6a8a',{rx:.22}); k.poly([[-w*.062,0],[w*.062,0],[0,-h*.08]],d*.02,x,h*.72,d*.48,i%2?'paper':'#3a6a8a'); });
  k.box(w*.92,h*.07,d*.62,0,h*.34,d*.1,'wood'); k.box(w*.9,h*.24,d*.03,0,h*.2,d*.42,'#a8743a'); [-1,1].forEach(function(s){ k.box(w*.05,h*.31,d*.5,s*w*.4,h*.155,d*.05,'woodD'); });
  G.each(5,function(i,t){ var x=t*w*.8; k.box(w*.14,h*.06,d*.4,x,h*.405,d*.1,'woodL'); var c=['red','#e4a43a','green','#a85a8a','clay'][i]; [-.04,0,.04].forEach(function(o,j){ k.sphere(w*.028,x+w*o,h*.455+(j===1?h*.025:0),d*.12,c,{seg:7}); }); });
  [-.24,.08,.3].forEach(function(x){ k.sphere(w*.05,w*x,h*.6,-d*.3,'#a89060',{sy:1.2,seg:8}); k.box(w*.008,h*.15,d*.02,w*x,h*.72,-d*.3,'dark'); });
});

// ───── 마차 안
function cwin(k,x,y,ww,hh,d){ k.box(ww*1.14,hh*1.16,d*.15,x,y,-d*.2,'brass'); k.box(ww,hh,d*.12,x,y,-d*.05,'#b4d8f0',{glow:true}); k.poly([[-ww*.5,-hh*.12],[-ww*.2,hh*.08],[ww*.05,-hh*.1],[ww*.3,hh*.02],[ww*.5,-hh*.15],[ww*.5,-hh*.5],[-ww*.5,-hh*.5]],d*.06,x,y,d*.05,'#7a9a6a'); k.box(ww*.03,hh,d*.08,x,y,d*.12,'woodD');
  [-1,1].forEach(function(s){ k.poly([[s*ww*.54,hh*.52],[s*ww*.2,hh*.52],[s*ww*.34,hh*.1],[s*ww*.46,-hh*.1],[s*ww*.34,-hh*.5],[s*ww*.58,-hh*.5]],d*.18,x,y,d*.22,'#8a2a32'); }); k.box(ww*1.24,hh*.09,d*.3,x,y+hh*.57,d*.25,'#6a1a28'); }
p('setc_carriage_side','마차 옆벽과 창문','back','carriage interior side wall with curtained windows',[2.9,2.1,.08],function(k,w,h,d){
  k.box(w,h,d*.3,0,h/2,-d*.35,'#6a4630'); [-.49,0,.49].forEach(function(x){ k.box(w*.022,h,d*.4,w*x,h/2,-d*.15,'woodD'); }); [.03,.44,.96].forEach(function(y){ k.box(w,h*.035,d*.5,0,h*y,-d*.1,'woodD'); });
  [-.245,.245].forEach(function(x){ k.box(w*.38,h*.28,d*.15,w*x,h*.23,-d*.18,'#8a6040'); cwin(k,w*x,h*.69,w*.28,h*.36,d); }); k.box(w*.07,h*.022,d*.4,w*.06,h*.42,d*.2,'brass'); k.box(w,h*.012,d*.3,0,h*.47,0,'brass');
});
p('setc_carriage_back','마차 뒷벽','back','padded carriage rear wall with small window',[2.4,2.1,.08],function(k,w,h,d){
  k.box(w,h,d*.3,0,h/2,-d*.35,'#7a2a32'); [-.485,.485].forEach(function(x){ k.box(w*.035,h,d*.5,w*x,h/2,-d*.1,'woodD'); }); k.box(w,h*.05,d*.5,0,h*.975,-d*.1,'woodD');
  for(var i=0;i<7;i++) for(var j=0;j<3;j++) k.sphere(w*.012,w*(-.39+i*.13),h*(.52+j*.1)+(i%2)*h*.025,-d*.15,'brass',{sz:.3,edge:false});
  cwin(k,0,h*.84,w*.3,h*.17,d);
});
p('setc_carriage_seat','마차 쿠션 좌석','back','tufted velvet carriage bench seat',[2.2,1.35,.65],function(k,w,h,d){
  k.box(w*.98,h*.24,d*.82,0,h*.12,-d*.06,'woodD'); G.each(3,function(i,t){ k.box(w*.26,h*.14,d*.04,t*w*.9,h*.12,d*.37,'wood'); k.sphere(w*.012,t*w*.9,h*.12,d*.41,'brass'); });
  k.box(w,h*.14,d*.95,0,h*.31,0,'#a8323c'); k.box(w*.99,h*.025,d*.04,0,h*.37,d*.48,'brass');
  G.each(4,function(i,t){ var x=t*w*.96; k.box(w*.23,h*.52,d*.24,x,h*.65,-d*.34,'#9a2a36'); k.cyl(w*.115,w*.115,d*.24,x,h*.9,-d*.34,'#9a2a36',{rx:PI/2,sz:h*.1/(w*.115),seg:14}); [.55,.76].forEach(function(y){ k.sphere(w*.012,x,h*y,-d*.2,'brass'); }); });
  [-1,1].forEach(function(s){ k.box(w*.05,h*.2,d*.8,s*w*.475,h*.46,0,'woodD'); }); k.box(w*.18,h*.2,d*.2,-w*.3,h*.48,0,'#c4a05a',{rz:.25});
});
p('setc_carriage_roof','마차 천장','air','carriage ceiling with ribs and hanging lamp',[2.4,.5,2.6],function(k,w,h,d){
  k.box(w,h*.14,d,0,h*.9,0,'#8a6040'); [-.45,0,.45].forEach(function(z){ k.box(w,h*.14,d*.07,0,h*.78,d*z,'woodD'); }); [-1,1].forEach(function(s){ k.box(w*.07,h*.26,d,s*w*.465,h*.72,0,'woodD'); });
  k.cyl(w*.008,w*.008,h*.3,0,h*.57,0,'dark'); k.cyl(w*.02,w*.06,h*.1,0,h*.4,0,'brass',{seg:8}); k.cyl(w*.045,w*.045,h*.22,0,h*.24,0,'#ffd878',{seg:6,glow:true}); k.cyl(w*.06,w*.02,h*.1,0,h*.08,0,'brass',{seg:8}); k.light(0,h*.2,0,.5,3.5);
});

// ───── 장면
var SB=window.bgScenes; if(!SB) return;
var D=SB.dsl, F=D.F, B=D.B, L=D.L, R=D.R, A=D.A, ON=D.ON, GR=D.GR, X=D.X, room=D.room, out=D.out;
var CAT='판타지·이세계';
function S(no,n,k,rm,put,cam){ SB.add({cat:CAT, no:no, id:'s'+('00'+no).slice(-3), n:n, k:k, room:rm, put:put, cam:cam}); }
function floor(key){ return [F(key+'_n',0,3.3),F(key+'_m',0,6.3),F(key+'_f',0,9.3)]; }
function walls(key,xs){ return xs.map(function(x){ return B(key,x,0); }); }
function alleyRoom(g,s,f,half){ var r=out(g,s,f); r.left=-half; r.right=half; r.back=20; return r; }
var W3=[-3.35,0,3.35];

S(51,'왕국 전경',['왕국 전경','왕국','왕도','수도 전경','왕국 풍경'],out('grass','day','mountain'),[
  F('setc_royal_castle',0,62),F('setc_city_roofs',-24,50),F('setc_city_roofs',24,50),F('setc_city_roofs',-8,45),F('setc_city_roofs',9,44),F('setc_city_roofs',-22,38),F('setc_city_roofs',22,37),F('setc_city_roofs',0,35),
  F('setc_rampart',-18,30),F('setc_rampart',0,30.5),F('setc_rampart',18,30),F('tree_grove_mixed',-14,25),F('tree_grove_pine',14,25),F('water_stream',-4,26),F('tree_zelkova',-18,24),X(['nat_round_tree','poly_tree'],6,-17,17,23,28),A('water_cloud_cumulus',-18,17,55),A('water_cloud_cumulus',20,19,60)],{eye:11,horizon:340,fov:70});

S(52,'왕국 성문',['왕국 성문','왕도 성문','왕성 정문','성문 입구'],out('stone','day','mountain'),[
  F('setc_grand_gate',0,22),F('cas_wall',-8.4,22.4),F('cas_wall',8.4,22.4),F('cas_wall',-13.2,22.4),F('cas_wall',13.2,22.4),F('setc_royal_castle',0,55),
  F('cas_armor',-3,12),F('cas_armor',3,12),F('fan_street_brazier',-3.8,9),F('fan_street_brazier',3.8,9),F('fan_cart_goods',-4.6,7),F('crate',4.4,6.4),F('barrel',3.6,6),F('fan_signpost',3.4,5),X(['plant_grass_tuft'],6,-7,7,8,18)]);

S(53,'왕국 중앙 광장',['중앙 광장','왕국 광장','왕도 광장','분수 광장'],out('stone','day','village'),[
  F('setc_fountain',0,13),F('setc_king_statue',-6.4,15),F('setc_shop_house',-11,21),F('setc_tall_house',-5.8,25),F('setc_shop_house',7,23),F('setc_tall_house',12,21),F('setc_royal_castle',0,60),
  F('fan_market_stall',-5.4,9.5),F('setc_rug_stall',5.6,10),F('st_bench',-3.4,7),F('cas_banner_long',4.6,14),F('plant_planter_urn',3.6,7.6),F('plant_planter_urn',-4.8,5.6),F('fan_cart_goods',5.2,6.4),A('lei_balloons',6,4,18)]);

S(54,'왕국 상점 거리',['상점 거리','상점가','왕국 상점','왕도 거리'],out('stone','day','village'),[
  F('setc_shop_house',-6,12),F('setc_shop_house',6,13),F('setc_tall_house',-6,17),F('setc_tall_house',6,18),F('setc_shop_house',-6.4,23),F('setc_shop_house',6.4,24),F('setc_tall_house',-5,31),F('setc_shop_house',4.6,33),F('setc_royal_castle',0,65),
  F('setc_rug_stall',-4.4,8),F('shop_flower_stand',4,7.4),F('fan_signpost',3.2,10),F('barrel',-3.4,5.6),F('crate',-4,5),F('kit_menu_stand',2.8,5),F('st_streetlight',-3.2,15),F('st_streetlight',3.2,20)]);

S(55,'왕궁 알현실',['알현실','왕궁 알현','왕좌의 방','옥좌','알현'],room(13,5.8,5.4),[
  B('setc_wall_palace',-3.5,0),B('setc_wall_palace',0,0),B('setc_wall_palace',3.5,0),B('setc_drape_window',-3.9,.3),B('setc_drape_window',3.9,.3),B('cas_shield_crest',0,3.6),B('cas_banner_long',-1.8,1.6),B('cas_banner_long',1.8,1.6)].concat(floor('setc_marble'),[F('setc_red_carpet',0,3.6),F('setc_red_carpet',0,8),F('cas_throne',0,10.6),F('setc_candelabra',-2,9.6),F('setc_candelabra',2,9.6),GR('cas_pillar',[-4.4,4.4],[7,10]),F('cas_armor',-3.1,11),F('cas_armor',3.1,11),A('cas_chandelier',-2.2,3.8,8),A('cas_chandelier',2.2,3.8,8)]));

S(56,'왕궁 연회장',['연회장','연회','무도회','만찬장','파티장'],room(13,6.4,5.4),[].concat(
  walls('setc_wall_palace',[-4.9,-1.65,1.65,4.9]),[B('setc_drape_window',-3.3,.3),B('setc_drape_window',0,.3),B('setc_drape_window',3.3,.3),B('cas_banner_long',-5.5,1.6),B('cas_banner_long',5.5,1.6)],floor('setc_marble'),
  [F('setc_banquet_table',-3.4,6.4),F('setc_banquet_table',3.4,6.4),F('setc_candelabra',-1.8,11.6),F('setc_candelabra',1.8,11.6),F('setc_candelabra',-5.4,11.4),F('setc_candelabra',5.4,11.4),GR('cas_pillar',[-5.8,5.8],[10]),A('cas_chandelier',0,3.7,7),A('cas_chandelier',-3.2,3.9,10),A('cas_chandelier',3.2,3.9,10)]));

S(57,'왕궁 복도',['왕궁 복도','궁전 복도','성 복도','회랑'],room(18,3,4.6),[].concat(
  [B('setc_wall_palace',-1.6,0),B('setc_wall_palace',1.6,0),B('arc_double_door',0,0),B('cas_shield_crest',0,2.9)],floor('setc_marble'),
  [F('setc_red_carpet',0,3.6),F('setc_red_carpet',0,10),L('setc_drape_window',6,.2),L('setc_drape_window',9.6,.2),L('setc_drape_window',13.4,.2),R('setc_portrait',6.2,1.4),R('setc_portrait',9.8,1.4),R('setc_portrait',13.4,1.4),
   F('cas_armor',2.4,7.8),F('cas_armor',2.4,11.8),F('cas_armor',2.4,15.4),F('setc_candelabra',-2.4,8),F('setc_candelabra',-2.4,11.6),F('plant_planter_urn',2.4,5.2),A('cas_chandelier',0,3.3,8),A('cas_chandelier',0,3.3,13)]));

S(58,'왕궁 정원',['왕궁 정원','궁전 정원','장미 정원','황궁 정원','왕궁 후원'],out('grass','day','forest'),[
  F('setc_fountain',2.4,14),F('setc_gazebo',-6,13),F('setc_royal_castle',0,48),F('plant_hedge_arch',0,22),F('plant_hedge_box',-4,22),F('plant_hedge_box',4,22),F('plant_hedge_box',-7.2,22),F('plant_hedge_box',7.2,22),
  F('tree_topiary_spiral',-3.6,8.6),F('tree_topiary_spiral',4.4,8.6),F('tree_topiary_balls',-4.8,18),F('tree_topiary_balls',7,16),F('plant_rose_arch',6.4,11),F('plant_rose_bush',-3.4,6),F('plant_rose_bush',3.6,5.6),F('plant_tulips',-4.6,7.4),F('plant_hydrangea',4.8,7),F('plant_planter_urn',-2.6,4.8),F('setc_tea_table',2.8,6.8),F('rock_gravel_path',0,5)]);

S(59,'왕궁 지하 감옥',['지하 감옥','지하감옥','감옥','옥사','죄수'],room(10,3.8,3.6),[].concat(
  walls('setc_wall_stone',[-2.7,0,2.7]),[B('dun_cell_bars',-2,0),B('dun_old_door',1.1,0),B('setc_barred_window',2.8,2.2),B('dun_chains',2.8,.4),B('dun_spider_web',-3.3,1.9)],floor('setc_flag'),
  [L('setc_wall_stone',7.6,0),R('setc_wall_stone',7.6,0),L('dun_cell_bars',7.4,0),R('cas_wall_torch',6.4,1.4),L('cas_wall_torch',5.6,1.5),F('setc_straw_bed',-2.4,6.4),F('dun_bone_pile',2.7,7.2),F('prop_boxes_moving',3,8.6),F('barrel',-3,8.4),F('dun_rubble',2.4,4.6),A('dun_chains',-.9,2.2,8.4)]));

S(60,'귀족 저택',['귀족 저택','저택','공작저','백작저','대저택'],out('stone','day','forest'),[
  F('setc_mansion',0,24),F('plant_hedge_round',-9,16),F('plant_hedge_round',9,16),F('tree_cypress',-12,20),F('tree_cypress',12,20),F('setc_fountain',-5.4,13),F('tree_topiary_cone',-3.4,17),F('tree_topiary_cone',3.4,17),
  F('st_iron_gate',-5.2,7),F('st_iron_gate',5.2,7),F('st_streetlight',3.4,10),F('plant_rose_bush',-3.2,6),F('plant_rose_bush',3.4,6),F('fan_cart_goods',7,12),X(['plant_tulips','plant_daisy'],6,-8,8,11,16)]);

S(61,'귀족 저택 응접실',['응접실','저택 응접실','살롱','귀족 거실'],room(9,4.8,3.8),[].concat(
  [B('setc_wall_palace',-3.3,0),B('setc_wall_palace',0,0),B('setc_wall_palace',3.3,0),B('arc_fireplace',0,0),B('setc_portrait',0,2.2),B('setc_drape_window',-3.1,.1),B('home_bookcase',3.4,0),B('home_wall_clock',1.7,2.4),
   F('cas_carpet_long',0,4.2),F('setc_rococo_sofa',-2.4,6.2),F('setc_rococo_sofa',2.5,6.2),F('setc_tea_table',-1.2,4.8),F('setc_candelabra',-1.5,8.4),F('setc_candelabra',1.5,8.4),F('plant_planter_urn',-4,7.4),F('plant_planter_urn',4,7.2),R('setc_portrait',7.6,1.3),L('setc_drape_window',7.6,.1),A('cas_chandelier',0,2.7,5.8)]));

S(62,'시골 마을 전경',['시골 마을 전경','마을 전경','마을 풍경','시골 전경'],out('grass','day','mountain'),[
  F('fan_timber_house',-5,26),F('fan_thatch_hut',4,24),F('fan_thatch_hut',-14,30),F('fan_timber_house',12,31),F('setc_tall_house',2,36),F('fan_thatch_hut',-8,40),F('fan_timber_house',-20,42),F('fan_thatch_hut',17,40),F('setc_shop_house',8,46),
  F('water_windmill',-17,24),F('plant_wheat_field',-8,17),F('plant_wheat_field',-4.6,18.5),F('plant_cabbage_rows',8,17),F('plant_veg_garden',12,20),F('fan_haystack',5,16),F('fan_stable_fence',11,25),F('fan_well',0,22),F('water_stream',-12,18),
  X(['tree_zelkova','nat_round_tree','tree_apple'],9,-24,24,28,52),X(['poly_bush','plant_shrub_round'],7,-13,13,16,24)],{eye:8,horizon:330,fov:70});

S(63,'시골 마을 거리',['시골 마을 거리','마을 거리','시골 마을','마을 길'],out('dirt','day','mountain'),[
  F('fan_thatch_hut',-6,11),F('fan_timber_house',6.4,15),F('fan_timber_house',-7,19),F('fan_thatch_hut',5.6,23),F('fan_thatch_hut',-4,30),F('fan_timber_house',3.6,34),
  F('fan_stable_fence',4.6,9),F('fan_haystack',3.8,7),F('fan_well',-3.4,8),F('fan_cart_goods',-4.2,5.8),F('fan_signpost',2.8,5.2),F('barrel',4,5.6),F('tree_zelkova',-12,24),F('tree_apple',9,12),X(['plant_grass_tuft','plant_weeds','plant_shrub_round','plant_daisy'],10,-6,6,6,18)]);

S(64,'마을 뒷골목',['뒷골목','마을 뒷골목','어두운 골목','뒤골목'],alleyRoom('stone','cloudy','village',2.7),[
  L('setc_alley_wall',5.8,0),R('setc_alley_wall',5.8,0),L('setc_alley_wall',9.8,0),R('setc_alley_wall',9.8,0),L('setc_alley_wall',13.8,0),R('setc_alley_wall',13.8,0),
  F('setc_tall_house',-1.8,23),F('setc_tall_house',1.8,24),F('setc_clothesline',0,15),F('barrel',-2,5.6),F('crate',-2.1,6.6),F('barrel',2.1,8.6),F('setc_junk_pile',1.8,5),F('prop_boxes_moving',-1.9,10),F('crate',2,12),F('water_puddle',-.3,4.4),F('st_garbage_bags',1.9,10.6),R('cas_wall_torch',7.6,1.7)]);

S(65,'빈민가',['빈민가','빈민촌','슬럼','판자촌'],out('dirt','cloudy','village'),[
  F('setc_shack',-5,9.6),F('setc_shack',5.4,11.4),F('setc_lean_tent',-4,6.6),F('setc_shack',-6.4,16),F('setc_shack',3.6,19),F('setc_shack',-2.4,24),F('setc_tall_house',9,24),F('setc_tall_house',-11,28),F('setc_lean_tent',5,8),
  F('setc_clothesline',-1.4,17),F('setc_junk_pile',3.2,5.4),F('setc_junk_pile',-4,13),F('barrel',4.4,6.4),F('crate',-2.8,5),F('water_puddle',1.2,7),F('nat_dead_tree',9,16),F('fan_street_brazier',2.6,10),X(['plant_weeds','dun_rubble'],5,-6,6,9,18)]);

S(66,'주점 내부',['주점 내부','주점','선술집','펍','술집'],room(11,5.4,3.6),[].concat(
  walls('setc_wall_plank',W3),[B('setc_keg_rack',-3.6,0),B('setc_bottle_shelf',-.6,1),B('arc_double_door',3.4,0),B('setc_trophy_head',1.4,2.2),F('setc_bar_counter',-2,9),
  F('setc_tavern_table',-2.8,5.2),F('setc_tavern_table',2.8,5.8),F('setc_tavern_table',2.6,8.6),F('barrel',4.6,7),F('crate',-4.6,7.2),F('kit_bar_stool',-2.8,7.8),F('kit_bar_stool',-1.4,7.8),L('cas_wall_torch',8.8,1.5),R('cas_wall_torch',8.6,1.5),R('arc_arch_window',9.6,.7),A('cas_chandelier',0,2.6,6.6),A('arc_ceiling_beams',0,3.2,9)]));

S(67,'주점 카운터',['주점 카운터','바 카운터','술집 카운터','선술집 카운터'],room(6.4,3.8,3.2),[
  B('setc_wall_plank',-2.2,0),B('setc_wall_plank',1.2,0),B('setc_bottle_shelf',-.9,1),B('setc_keg_rack',2.4,0),B('kit_wine_rack',-3,0),B('arc_ceiling_beams',0,2.9),
  F('setc_bar_counter',0,4.9),ON('prop_candlestick',1.1),F('kit_bar_stool',-1.5,4.2),F('kit_bar_stool',-.4,4.2),F('kit_bar_stool',1.7,4.2),F('barrel',-3,4.6),F('kit_sacks',3.1,4.4),L('cas_wall_torch',5.6,1.5),R('cas_wall_torch',5.6,1.5),A('cas_chandelier',1.4,2.4,4.6),A('setc_hanging_herbs',-2,2.4,5.6)]);

S(68,'여관 객실',['여관 객실','여관방','여관 방','여관'],room(7,3.5,2.9),[
  B('setc_wall_timber',-1.75,0),B('setc_wall_timber',1.75,0),B('arc_arch_window',0,.8),B('home_wardrobe',2.7,0),B('arc_ceiling_beams',0,2.6),B('setc_portrait',-2.5,1.4),
  F('setc_inn_bed',-2.4,4.7),F('setc_night_stand',-1.1,6.2),F('table',1.5,5.8),ON('prop_candlestick'),F('sch_student_chair',1,5),F('prop_suitcase',2.8,4.6),F('crate',2.9,6),F('cas_carpet_long',.2,3.5),R('arc_sliding_door',5.8,0),L('cas_wall_torch',5.8,1.4)]);

S(69,'모험가 길드',['모험가 길드','길드','모험가','의뢰 게시판','길드 접수'],room(11,5.4,4),[].concat(
  walls('setc_wall_plank',W3),[B('setc_trophy_head',0,2.7),B('cas_banner_long',-2.1,1.2),B('cas_banner_long',2.1,1.2),B('setc_weapon_wall',3.9,1),B('fan_potion_shelf',-4.1,0),
  F('fan_guild_counter',0,9.2),ON('prop_candlestick',.9),F('fan_notice_board',-3.4,7.6),F('fan_notice_board',-4,5.4),F('setc_tavern_table',3,5.6),F('setc_tavern_table',4,8.2),F('fan_weapon_barrel',3.2,9.6),F('barrel',4.7,6.8),F('crate',-4.8,9),F('cas_carpet_long',0,3.6),L('cas_wall_torch',9.2,1.6),R('cas_wall_torch',9.2,1.6),R('arc_arch_window',10,.9),A('cas_chandelier',0,3,6.6)]));

S(70,'대장간',['대장간','대장장이','화덕','모루'],room(8.4,4.4,3.5),[].concat(
  walls('setc_wall_stone',[-2.9,0,2.9]),[B('fan_tool_wall',.5,1.2),B('setc_weapon_wall',3,.9),F('fan_forge',-2.5,6.4),F('fan_anvil',-1,4.8),F('setc_quench_trough',2.2,5.8),F('fan_weapon_barrel',3.4,7),F('barrel',3.1,4.6),F('crate',-3.2,4.5),F('kit_sacks',.4,7.6),F('table',1.4,7.4),ON('prop_toolbox'),
  L('cas_wall_torch',7,1.5),R('cas_sword_rack',6.8,.5),A('arc_ceiling_beams',0,3.1,6)],floor('setc_flag').slice(0,2)));

S(71,'장비 상점',['장비 상점','무기 상점','무기점','방어구','장비점'],room(8.4,4.6,3.4),[].concat(
  walls('setc_wall_plank',[-3,0,3]),[B('setc_weapon_wall',0,.9),B('cas_sword_rack',-3,.8),B('cas_shield_crest',2.6,2),B('cas_shield_crest',3.7,1),
  F('shop_cafe_counter',0,6.8),ON('prop_candlestick',.6),F('setc_armor_stand',-3,6.2),F('setc_armor_stand',-2.2,7.4),F('cas_armor',3,6.4),F('setc_armor_stand',3.5,4.8),F('fan_weapon_barrel',-3.1,4.6),F('fan_weapon_barrel',1.9,7.6),F('crate',2.8,4),L('setc_weapon_wall',7,.8),R('cas_sword_rack',7,.8),A('cas_chandelier',0,2.7,5)]));

S(72,'마도구 상점',['마도구 상점','마도구','마법 상점','마법 도구'],room(8.4,4.4,3.6),[].concat(
  walls('setc_wall_plank',[-2.9,0,2.9]),[B('setc_magic_shelf',-2.8,0),B('setc_magic_shelf',2.8,0),B('arc_round_window',0,2.1),B('setc_magic_shelf',0,0),
  F('shop_cafe_counter',.2,7),ON('cas_orb_stand',-.6),F('setc_artifact_table',-2.4,5.2),F('setc_artifact_table',2.5,5.6),F('cas_crystal',3.5,7.2),F('cas_spellbook_stand',-3.3,6.6),F('prop_telescope',3,4.2),F('prop_books_stack',-3,4.2),F('cas_spell_table',0,3.7),
  L('cas_library_ladder',7,0),R('fan_potion_shelf',7,0),A('setc_magic_lamps',-1.4,2.4,5.4),A('setc_magic_lamps',1.8,2.7,6.6)]));

S(73,'포션 상점',['포션 상점','포션','물약 가게','약초 가게','연금술 상점'],room(8,4.2,3.3),[].concat(
  walls('setc_wall_timber',[-2.8,0,2.8]),[B('fan_potion_shelf',-2.9,0),B('fan_potion_shelf',-1.45,0),B('fan_potion_shelf',1.45,0),B('fan_potion_shelf',2.9,0),B('arc_round_window',0,1.8),
  F('shop_cafe_counter',0,5.8),ON('sch_flasks',-.5),F('setc_potion_display',-2.5,5),F('setc_potion_display',2.6,5.2),F('cas_cauldron',3,6.8),F('kit_sacks',-2.9,6.8),F('barrel',-3,4),F('plant_planter_tiered',3,4),
  L('kit_pantry',6.6,0),R('cas_alchemy_table',6.6,0),A('setc_hanging_herbs',-1.8,2.4,5),A('setc_hanging_herbs',1.8,2.4,5),A('setc_hanging_herbs',0,2.7,7)]));

S(74,'노천 시장',['노천 시장','시장','장터','저잣거리','노점'],out('stone','day','village'),[
  F('setc_rug_stall',-4.2,7.4),F('fan_market_stall',4.2,8),F('fan_market_stall',-5,11.6),F('setc_rug_stall',5.2,12.4),F('setc_rug_stall',-4,17),F('fan_market_stall',3.8,18),F('setc_shop_house',-10,23),F('setc_tall_house',-4,28),F('setc_shop_house',4,29),F('setc_tall_house',10,23),
  F('fan_cart_goods',-3.4,5.2),F('crate',3.2,5),F('barrel',3.9,5.4),F('kit_sacks',2.8,6),F('shop_veg_stand',-6,15),F('plant_flower_cart',6.4,15),F('fan_signpost',1.8,15),A('lei_paper_lanterns',0,3.8,14)]);

S(75,'마차 내부',['마차 내부','마차 안','마차','마차 객차'],room(4.2,1.25,2.15),[
  B('setc_carriage_back',0,0),B('setc_carriage_seat',0,0),L('setc_carriage_side',3,0),R('setc_carriage_side',3,0),A('setc_carriage_roof',0,1.95,3.4),F('prop_suitcase',-.9,3.3),ON('prop_handbag')],{eye:1.25,horizon:400,fov:70});
})();
