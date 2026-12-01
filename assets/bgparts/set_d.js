/* 장면 76~100: 판타지·이세계 (중세 유럽풍). scenes.js 뒤에 불러온다. */
(function(){
"use strict";
var G=window.BGH, PI=G.PI, n=G.n, p=G.pack('장면 소품');
// ── 그리기 도우미
function ell(k,x,y,z,rx,ry,rz,c,o){ var q={sy:ry/rx,sz:rz/rx,seg:(o&&o.seg)||9}; if(o){ if(o.glow) q.glow=true; if(o.edge===false) q.edge=false; } k.sphere(rx,x,y,z,c,q); }
function pick(k,a){ return a[Math.floor(k.rand()*a.length)]; }
function blocks(k,w,h,d,z,rows,cols,cs){ var rh=h/rows, cw=w/cols; for(var j=0;j<rows;j++) for(var i=0;i<cols;i++){ var off=j%2?cw*.22:-cw*.22; var x=-w/2+cw*(i+.5)+(i>0&&i<cols-1?off:0); k.box(cw*(i>0&&i<cols-1?.94:.5),rh*.88,d,x,rh*(j+.5),z,pick(k,cs)); } }
function zs(r,d){ return Math.min(1,d*.45/r); }   // 둥근 것이 깊이를 넘지 않게
function hline(k,x1,z1,x2,z2,t,y,th,c){ var dx=x2-x1, dz=z2-z1; k.box(Math.sqrt(dx*dx+dz*dz),th,t,(x1+x2)/2,y,(z1+z2)/2,c,{ry:-Math.atan2(dz,dx),glow:true}); }
function fire(k,x,y,z,r,h,c1,c2){ k.cyl(0,r,h,x,y+h/2,z,c1||'#ff7a2a',{glow:true,seg:6}); k.cyl(0,r*.55,h*.65,x,y+h*.325,z+r*.65,c2||'#ffd84a',{glow:true,seg:6}); }

// ── 들판·숲
p('setd_country_road','시골 흙길','floor','winding dirt country road with wheel ruts',[3.6,.08,10],function(k,w,h,d){
  G.each(10,function(i,t){ var x=Math.sin(i*.75)*w*.14, z=-t*d*.9; k.box(w*.66,h*(.5+(i%2)*.1),d*.112,x,h*(.25+(i%2)*.05),z,'#b89a6c',{edge:false}); [-1,1].forEach(function(s){ k.box(w*.05,h*.2,d*.09,x+s*w*.16,h*.72,z,'#8a6e48',{edge:false}); }); });
  G.each(14,function(i){ var s=i%2?1:-1; ell(k,s*w*(.36+k.rand()*.1),h*.4,d*(k.rand()-.5)*.9,w*.025,h*.4,w*.025,'stone'); }); });
p('setd_rail_fence','목장 울타리','floor','rustic split rail wooden fence',[4,1.1,.25],function(k,w,h,d){ var c=n(w/1,3,9); for(var i=0;i<c;i++){ var x=-w/2+d*.3+(w-d*.6)*i/(c-1); k.box(w*.035,h*(.88+k.rand()*.12),d*.5,x,h*.47,0,'woodD'); }
  [.35,.68].forEach(function(y){ k.box(w*.98,h*.09,d*.25,0,h*y,d*.3,'wood',{rz:(k.rand()-.5)*.03}); }); });
p('setd_root_arch','거대 뿌리 아치','floor','giant twisted tree roots forming an arch',[7,5,1.6],function(k,w,h,d){
  [-1,1].forEach(function(s){ k.cyl(w*.06,w*.12,h*.7,s*w*.37,h*.35,0,'#5a4028',{seg:7,sz:d*.7/(w*.24),rz:s*.12}); G.bar(k,s*w*.33,h*.68,s*w*.12,h*.9,w*.08,0,'#5a4028'); G.bar(k,s*w*.4,h*.3,s*w*.47,h*.02,w*.045,d*.3,'#4a3420'); G.bar(k,s*w*.36,h*.2,s*w*.25,h*.02,w*.035,d*.35,'#4a3420'); ell(k,s*w*.38,h*.76,0,w*.12,h*.12,d*.45,'#3f5a32'); });
  k.box(w*.28,h*.1,d*.55,0,h*.9,0,'#5a4028'); G.each(5,function(i,t){ ell(k,t*w*.6,h*.93,-d*.1,w*.1,h*.07,d*.4,i%2?'#3f5a32':'#52703e'); k.box(w*.012,h*(.15+(i%3)*.08),d*.05,t*w*.45,h*(.82-(i%3)*.04),d*.34,'#52703e'); }); });
p('setd_canvas_tent','원정대 천막','floor','medieval canvas expedition tent with flag',[3.2,2.6,2.6],function(k,w,h,d){
  k.cyl(w*.4,w*.42,h*.38,0,h*.19,0,'#c8b894',{seg:8,sz:d*.9/(w*.84)}); k.cyl(w*.02,w*.5,h*.46,0,h*.61,0,'#a8483a',{seg:8,sz:d/w}); k.cyl(w*.508,w*.508,h*.04,0,h*.39,0,'#e0d4b0',{seg:8,sz:d/w});
  k.poly([[-w*.15,0],[w*.15,0],[0,h*.36]],d*.06,0,0,d*.44,'night'); [-1,1].forEach(function(s){ k.poly([[0,0],[s*w*.1,0],[0,h*.34]],d*.03,s*w*.06,0,d*.49,'#e0d4b0'); G.bar(k,s*w*.4,h*.4,s*w*.5,0,w*.012,d*.35,'woodD'); });
  k.box(w*.02,h*.18,d*.025,0,h*.9,0,'woodD'); k.poly([[0,0],[w*.18,-h*.035],[0,-h*.08]],d*.02,w*.01,h*.99,0,'#3a5a8a'); });
p('setd_cook_tripod','모닥불 솥걸이','floor','campfire with cooking pot on tripod',[1.4,1.5,1.2],function(k,w,h,d){
  G.each(8,function(i){ var a=i*PI/4; ell(k,Math.cos(a)*w*.38,h*.05,Math.sin(a)*d*.38,w*.09,h*.06,d*.09,'stone'); });
  [-1,1].forEach(function(s){ k.box(w*.5,h*.06,d*.08,0,h*.06,s*d*.06,'woodD',{ry:s*.6}); G.bar(k,s*w*.46,0,0,h*.98,w*.035,0,'woodD'); });
  G.bar(k,0,0,0,h*.96,w*.025,-d*.35,'woodD'); k.box(w*.012,h*.38,d*.012,0,h*.76,0,'dark'); k.cyl(w*.2,w*.16,h*.22,0,h*.47,0,'dark',{sz:zs(w*.2,d)}); k.torus(w*.2,w*.018,0,h*.58,0,'metal',{rx:PI/2,sy:Math.min(1,d/w)});
  [-.14,.02,.16].forEach(function(x,i){ fire(k,w*x,h*.06,d*.05*(i-1),Math.min(w*.08,d*.1),h*(.2+(i%2)*.08)); }); k.light(0,h*.35,d*.4,1,5); });
p('setd_bedroll','침낭과 배낭','floor','adventurer bedroll and leather backpack',[1.8,.6,1],function(k,w,h,d){
  k.box(w*.62,h*.16,d*.7,-w*.16,h*.08,0,'#7a8a5a'); k.box(w*.18,h*.14,d*.55,-w*.36,h*.23,0,'paper'); k.cyl(h*.2,h*.2,d*.75,w*.04,h*.3,0,'#a8483a',{rx:PI/2,sz:1});
  k.box(w*.24,h*.7,d*.5,w*.34,h*.35,0,'wood'); k.box(w*.25,h*.28,d*.54,w*.34,h*.6,0,'woodD'); k.cyl(h*.14,h*.14,w*.3,w*.34,h*.86,0,'cloth',{rz:PI/2}); [-1,1].forEach(function(s){ k.box(w*.025,h*.5,d*.03,w*.34+s*w*.06,h*.4,d*.28,'brass'); }); });

// ── 물가·산·사막·늪
p('setd_river','흐르는 강물','floor','wide river band with pebble banks',[16,.4,6],function(k,w,h,d){
  k.box(w,h*.16,d*.74,0,h*.08,0,'#4f87a8',{edge:false});
  G.each(16,function(i){ k.box(w*(.03+k.rand()*.07),h*.04,d*.02,w*(k.rand()-.5)*.9,h*.2,d*(k.rand()-.5)*.62,'#d4ecf4',{edge:false}); });
  [-1,1].forEach(function(s){ k.box(w,h*.3,d*.07,0,h*.15,s*d*.4,'#a89a7a',{edge:false}); G.each(14,function(i,t){ var r=w*(.014+k.rand()*.016); ell(k,t*w*.95,h*.34,s*d*(.4+k.rand()*.05),r,h*(.14+k.rand()*.18),d*.06,pick(k,['stone','#a09c92','#77736b'])); }); });
  [-.2,.05,.28].forEach(function(x,i){ ell(k,w*x,h*.5,d*(i-1)*.18,w*.018,h*.46,d*.06,'stone'); }); });
p('setd_lake','넓은 호수','floor','broad calm lake surface with shore',[18,.35,10],function(k,w,h,d){
  k.cyl(w*.5,w*.5,h*.18,0,h*.09,0,'#5a8cb0',{seg:20,sz:d/w,edge:true});
  G.each(26,function(i){ var t=(i+.5)/26; k.box(w*(.03+k.rand()*.09),h*.04,d*.012,w*(k.rand()-.5)*.6,h*.22,d*(t-.5)*.78,i%3?'#cfe6f0':'#f4c8a0',{edge:false}); });
  G.each(18,function(i){ var a=i*PI*2/18, r=w*(.014+k.rand()*.014); ell(k,Math.cos(a)*w*.48,h*.5,Math.sin(a)*d*.47,r,h*(.25+k.rand()*.24),r*.7,pick(k,['stone','#8b877f','#6f8a4a'])); }); });
p('setd_rowboat','노 달린 쪽배','floor','small wooden rowboat with oars',[3,.9,1.3],function(k,w,h,d){
  k.poly([[-w*.36,0],[w*.34,0],[w*.5,h*.75],[-w*.47,h*.62]],d*.7,0,0,0,'wood'); k.box(w*.94,h*.09,d*.08,0,h*.66,d*.37,'woodD',{rz:.04}); k.box(w*.94,h*.09,d*.08,0,h*.66,-d*.37,'woodD',{rz:.04});
  [-.22,.14].forEach(function(x){ k.box(w*.09,h*.06,d*.74,w*x,h*.72,0,'woodL'); }); k.box(w*.86,h*.05,d*.02,0,h*.34,d*.36,'woodD');
  G.bar(k,-w*.3,h*.97,w*.12,h*.4,h*.06,d*.46,'woodL'); k.box(w*.14,h*.18,d*.04,w*.16,h*.46,d*.46,'woodL',{rz:-.75}); });
p('setd_mountain_post','산길 난간 말뚝','floor','mountain trail rope posts and prayer flags',[3.4,1.5,.4],function(k,w,h,d){
  G.each(4,function(i,t){ var x=t*w*1.2; k.box(w*.035,h*(.7+(i%2)*.2),d*.35,x,h*(.35+(i%2)*.1),0,'woodD'); ell(k,x,h*.06,d*.1,w*.07,h*.09,d*.35,'stone'); });
  G.each(3,function(i){ var x=-w*.3+i*w*.3; G.bar(k,x-w*.15,h*(i%2?.84:.64),x+w*.15,h*(i%2?.64:.84),w*.012,0,'#8a7236'); k.poly([[-w*.04,0],[w*.04,0],[0,-h*.2]],d*.05,x,h*.72,d*.12,['red','paper','#3a5a8a'][i]); });
  k.box(w*.012,h*.3,d*.1,w*.45,h*.85,0,'woodD'); });
p('setd_beast_bones','거대 짐승 뼈','floor','giant beast ribcage and skull in sand',[5,2.2,2],function(k,w,h,d){
  G.each(6,function(i){ var x=-w*.2+i*w*.12, hh=h*(.95-Math.abs(i-2)*.12); [-1,1].forEach(function(s){ k.torus(w*.045,w*.012,x+s*w*.01,hh*.45,s*d*.3,'#e8e0c8',{sy:hh*.45/(w*.045),ry:PI/2*.55,arc:PI*1.1}); }); });
  G.bar(k,-w*.24,h*.5,w*.48,h*.3,h*.07,0,'#d8ceb0'); ell(k,-w*.37,h*.24,0,w*.12,h*.24,d*.3,'#e8e0c8'); k.box(w*.13,h*.1,d*.35,-w*.43,h*.06,d*.05,'#d8ceb0');
  [-1,1].forEach(function(s){ ell(k,-w*.39+s*w*.045,h*.3,d*.29,w*.022,h*.06,d*.04,'night'); G.bar(k,-w*.39+s*w*.07,h*.36,-w*.38+s*w*.11,h*.82,w*.022,0,'#d8ceb0'); }); });
p('setd_buried_ruin','모래에 묻힌 유적','floor','half buried columns in desert sand',[5,2.8,2],function(k,w,h,d){
  [[-.32,.92,.08],[-.04,.55,-.1],[.24,.74,.05]].forEach(function(q){ k.cyl(w*.065,w*.072,h*q[1],w*q[0],h*q[1]/2,0,'#c4a878',{seg:8,rz:q[2]}); k.box(w*.18,h*.07,d*.45,w*q[0]-Math.sin(q[2])*h*q[1]/2,h*q[1]+h*.02,0,'#d8c094',{rz:q[2]}); });
  k.box(w*.24,h*.14,d*.4,w*.34,h*.2,d*.2,'#c4a878',{rz:.35}); [-.3,.02,.3].forEach(function(x,i){ ell(k,w*x,h*(.14+(i%2)*.05),d*.12,w*.19,h*(.13+(i%2)*.05),d*.38,'#d8c690'); }); });
p('setd_swamp_pool','늪 웅덩이','floor','murky swamp pool with lily pads bubbles',[5,.45,3.4],function(k,w,h,d){
  k.cyl(w*.48,w*.5,h*.16,0,h*.08,0,'#4a5a34',{seg:11,sz:d/w}); k.cyl(w*.34,w*.34,h*.05,-w*.05,h*.19,0,'#2e3c28',{seg:11,sz:d/w,edge:false});
  G.each(8,function(i){ k.cyl(w*(.025+k.rand()*.025),w*.03,h*.05,w*(k.rand()-.5)*.65,h*.24,d*(k.rand()-.5)*.65,'#7a9a4a',{seg:8,sz:.8}); });
  G.each(7,function(i){ var r=w*(.012+k.rand()*.018); ell(k,w*(k.rand()-.5)*.5,h*.36,d*(k.rand()-.5)*.5,r,Math.min(r,h*.18),r,'#9ab47a'); });
  G.each(12,function(i){ var a=i*PI/6, bh=h*(.4+k.rand()*.5); k.box(w*.008,bh,d*.012,Math.cos(a)*w*.45,bh/2+h*.05,Math.sin(a)*d*.43,'#6a7a3a',{rz:(k.rand()-.5)*.5}); }); });
p('setd_swamp_tree','이끼 늘어진 늪나무','floor','crooked swamp tree with hanging moss',[4,4.2,2],function(k,w,h,d){
  [-1,0,1].forEach(function(s){ G.bar(k,s*w*.24,0,s*w*.04,h*.22,w*.05,s===0?d*.25:0,'#4a4030'); }); G.bar(k,0,h*.18,-w*.07,h*.55,w*.11,0,'#4a4030'); G.bar(k,-w*.07,h*.52,w*.04,h*.82,w*.08,0,'#4a4030');
  [[-.07,.55,-.42,.72],[0,.66,.4,.84],[.04,.8,-.18,.97],[.02,.5,.3,.56]].forEach(function(q){ G.bar(k,w*q[0],h*q[1],w*q[2],h*q[3],w*.035,0,'#4a4030'); });
  [[-.42,.72],[-.28,.66],[.4,.84],[.26,.76],[-.18,.95],[.3,.56],[.12,.72]].forEach(function(q,i){ var l=h*(.12+(i%3)*.07); k.poly([[-w*.05,0],[w*.05,0],[w*.015,-l],[-w*.01,-l*.6],[-w*.03,-l*.85]],d*.08,w*q[0],h*q[1],d*(i%2?.08:-.08),i%2?'#6f8250':'#586a40'); }); });
p('setd_plank_walk','썩은 널빤지 길','floor','rotten wooden plank walkway on posts',[1.6,.5,5],function(k,w,h,d){
  G.each(12,function(i,t){ k.box(w*(.8+k.rand()*.18),h*.14,d*.065,w*(k.rand()-.5)*.06,h*(.52+k.rand()*.08),t*d,i%3?'#8a7050':'#6a5238',{ry:(k.rand()-.5)*.12}); });
  [-1,1].forEach(function(s){ [-.4,0,.4].forEach(function(z){ k.cyl(w*.05,w*.06,h,s*w*.43,h*.5,d*z,'woodD',{seg:6}); }); }); });
p('setd_tide_rocks','해안 갯바위','floor','dark shore rocks with sea foam',[4,1.2,2],function(k,w,h,d){
  [[-.28,.5,.16],[-.03,.9,.17],[.24,.65,.18],[.4,.3,.09],[-.42,.28,.08]].forEach(function(q,i){ ell(k,w*q[0],h*q[1]*.5,d*(i%2?.12:-.08),w*q[2],h*q[1]*.5,d*.32,i%2?'#5a5a62':'#6e6a68',{seg:7}); });
  G.each(14,function(i,t){ ell(k,t*w*.92,h*.09,d*(.34+k.rand()*.08),w*(.02+k.rand()*.025),h*.07,d*.08,'#f4fafc',{edge:false}); }); });

// ── 항구·배
p('setd_harbor_house','항구 상가 건물','floor','tall narrow medieval harbor town building',[3.6,6.5,2.6],function(k,w,h,d){
  var c=pick(k,['#d8c8a4','#c49a7a','#b8c0b4','#e0d8c0']), roof=pick(k,['#8a3a2a','#3a4a6a','#6a4a32']);
  k.box(w*.9,h*.24,d*.86,0,h*.12,0,'stone'); k.box(w*.92,h*.5,d*.9,0,h*.49,0,c); [.25,.5,.74].forEach(function(y){ k.box(w*.96,h*.018,d*.94,0,h*y,0,'woodD'); });
  [.37,.62].forEach(function(y){ [-1,0,1].forEach(function(s){ k.box(w*.15,h*.12,d*.03,s*w*.27,h*y,d*.46,'night'); k.box(w*.012,h*.12,d*.02,s*w*.27,h*y,d*.485,'woodL'); k.box(w*.19,h*.012,d*.05,s*w*.27,h*(y-.068),d*.47,'woodL'); }); });
  G.gable(k,w,h*.25,d,h*.745,roof); k.box(w*.13,h*.08,d*.03,0,h*.82,d*.505,'night'); k.box(w*.1,h*.14,d*.2,w*.28,h*.89,-d*.2,'stone');
  k.box(w*.18,h*.16,d*.04,-w*.22,h*.08,d*.44,'woodD'); k.box(w*.3,h*.1,d*.04,w*.18,h*.11,d*.44,'night'); k.poly([[-w*.2,0],[w*.2,0],[w*.17,h*.045],[-w*.17,h*.045]],d*.18,w*.18,h*.165,d*.5,'red'); });
p('setd_sail_ship','정박한 범선','floor','moored wooden sailing ship with masts',[9,7,2.6],function(k,w,h,d){
  k.poly([[-w*.4,0],[w*.32,0],[w*.43,h*.2],[w*.4,h*.2],[-w*.44,h*.2],[-w*.47,h*.28],[-w*.45,h*.1]],d*.8,0,0,0,'#6a4228');
  k.box(w*.24,h*.1,d*.78,-w*.33,h*.25,0,'#7a5030'); k.box(w*.88,h*.025,d*.86,-w*.01,h*.2,0,'brass'); k.box(w*.82,h*.015,d*.84,-w*.02,h*.09,0,'woodD');
  G.each(6,function(i,t){ k.box(w*.028,h*.035,d*.04,t*w*.62,h*.145,d*.41,'night'); }); [-.39,-.33,-.27].forEach(function(x){ k.box(w*.03,h*.045,d*.04,w*x,h*.26,d*.4,'light',{glow:true}); });
  G.bar(k,w*.38,h*.2,w*.5,h*.31,h*.018,0,'woodD');
  [[-.17,.9],[.14,1]].forEach(function(q){ var x=w*q[0], top=h*q[1]; k.box(w*.016,top-h*.18,d*.07,x,(top+h*.18)/2,-d*.05,'woodD');
    [[.42,.2,.2],[.68,.15,.17]].forEach(function(s){ var y=h*s[0]*q[1], sw=w*s[1], sh=h*s[2]; k.poly([[-sw/2,0],[0,sh*.1],[sw/2,0],[sw*.42,sh],[-sw*.42,sh]],d*.06,x,y,d*.08,'paper'); k.box(sw*1.1,h*.012,d*.1,x,y+sh,d*.08,'woodD'); });
    k.poly([[0,0],[w*.07,-h*.015],[0,-h*.035]],d*.02,x+w*.01,top,-d*.05,'red'); });
  G.bar(k,w*.14,h*.93,w*.47,h*.28,h*.006,0,'dark'); G.bar(k,-w*.17,h*.84,-w*.44,h*.3,h*.006,0,'dark'); });
p('setd_dock_crane','항구 목조 기중기','floor','wooden harbor cargo crane with rope',[2.6,4.2,1.4],function(k,w,h,d){
  k.box(w*.5,h*.06,d,-w*.2,h*.03,0,'stone'); k.box(w*.1,h*.9,d*.2,-w*.25,h*.51,0,'woodD'); G.bar(k,-w*.28,h*.82,w*.44,h*.97,h*.035,0,'wood'); G.bar(k,-w*.25,h*.55,w*.1,h*.88,h*.025,0,'wood');
  k.torus(w*.17,w*.025,-w*.25,h*.35,d*.2,'wood'); [0,PI/2,PI/4,-PI/4].forEach(function(a){ k.box(w*.34,h*.012,d*.05,-w*.25,h*.35,d*.2,'woodL',{rz:a}); });
  k.box(w*.012,h*.5,d*.02,w*.38,h*.7,0,'dark'); k.torus(w*.035,w*.01,w*.38,h*.44,0,'metal'); k.box(w*.22,h*.15,d*.45,w*.38,h*.34,0,'woodL'); [-1,1].forEach(function(s){ G.bar(k,w*.38,h*.45,w*.38+s*w*.1,h*.41,h*.006,d*.2,'dark'); }); });
p('setd_net_rack','그물 말리는 걸대','floor','drying fishing net on wooden rack',[2.4,1.8,.6],function(k,w,h,d){
  [-1,1].forEach(function(s){ k.box(w*.04,h,d*.12,s*w*.46,h/2,0,'woodD'); k.box(w*.05,h*.05,d,s*w*.46,h*.025,0,'woodD'); }); k.box(w,h*.04,d*.15,0,h*.94,0,'wood');
  G.each(9,function(i,t){ G.bar(k,t*w*.85-w*.08,h*.92,t*w*.85+w*.08,h*.3,w*.006,d*.1,'#6a7a6a'); G.bar(k,t*w*.85+w*.08,h*.92,t*w*.85-w*.08,h*.3,w*.006,d*.12,'#6a7a6a'); });
  G.each(5,function(i,t){ ell(k,t*w*.78,h*.27,d*.14,w*.035,h*.045,d*.12,i%2?'red':'woodL'); }); });
p('setd_ship_mast','갑판 돛대','floor','ship mast with sail yard and rigging',[5.4,5.4,1],function(k,w,h,d){
  k.cyl(w*.05,w*.055,h*.07,0,h*.035,0,'woodD',{seg:10,sz:d*.9/(w*.11)}); k.cyl(w*.025,w*.032,h*.99,0,h*.495,0,'wood',{seg:10,sz:zs(w*.032,d)});
  k.box(w*.8,h*.03,d*.14,0,h*.9,d*.15,'woodD'); k.box(w*.72,h*.025,d*.12,0,h*.43,d*.15,'woodD');
  k.poly([[-w*.34,0],[-w*.14,h*.045],[w*.14,h*.045],[w*.34,0],[w*.37,h*.43],[-w*.37,h*.43]],d*.08,0,h*.455,d*.24,'paper'); [-.18,0,.18].forEach(function(x){ k.box(w*.006,h*.36,d*.03,w*x,h*.69,d*.3,'cloth'); });
  [-1,1].forEach(function(s){ G.bar(k,s*w*.49,h*.02,s*w*.03,h*.84,w*.007,-d*.1,'dark'); G.bar(k,s*w*.38,h*.02,s*w*.02,h*.84,w*.007,-d*.3,'dark'); G.each(6,function(i){ var t=(i+1)/9; k.box(w*.1*(1-t*.8)+w*.01,h*.007,d*.05,s*w*(.435-.405*t),h*(.02+.82*t),-d*.2,'dark'); }); });
  k.torus(w*.045,w*.012,0,h*.18,0,'#c4a85a',{rx:PI/2,sy:zs(w*.057,d)}); });
p('setd_deck_rail','선박 난간벽','floor','ship bulwark railing seen from front',[8,1.2,.35],function(k,w,h,d){
  k.box(w,h*.28,d*.6,0,h*.14,0,'#7a5030'); k.box(w,h*.1,d,0,h*.95,0,'woodD'); var c=n(w/.35,6,20); for(var i=0;i<c;i++){ var x=-w*.48+w*.96*i/(c-1); k.cyl(w*.008,w*.008,h*.64,x,h*.6,0,'woodL',{seg:6,sz:d*.5/(w*.016)}); ell(k,x,h*.55,0,w*.012,h*.1,d*.3,'woodL',{seg:6}); }
  [-.5,0,.5].forEach(function(s){ k.box(w*.025,h,d*.8,s*w*.97,h*.5,0,'wood'); }); });
p('setd_deck_rail_side','선박 옆 난간','floor','ship side railing running into distance',[.35,1.2,9],function(k,w,h,d){
  k.box(w*.6,h*.28,d,0,h*.14,0,'#7a5030'); k.box(w,h*.1,d,0,h*.95,0,'woodD'); G.each(16,function(i,t){ k.cyl(w*.14,w*.14,h*.64,0,h*.6,t*d*.96,i%5===0?'wood':'woodL',{seg:6}); if(i%5===0) k.box(w*.9,h,d*.022,0,h*.5,t*d*.98,'wood'); }); });
p('setd_ship_wheel','조타륜','floor','wooden ship steering wheel on stand',[1.2,1.5,.6],function(k,w,h,d){
  var r=Math.min(w*.4,h*.32), cy=h-r-h*.06; k.box(w*.72,h*.07,d,0,h*.035,0,'woodD'); k.box(w*.18,cy,d*.35,0,cy/2,-d*.2,'wood');
  k.torus(r,r*.1,0,cy,d*.1,'woodD',{seg:24}); k.torus(r*.55,r*.05,0,cy,d*.1,'woodL'); G.each(4,function(i){ var a=i*PI/4; k.box(r*2.35,r*.09,d*.1,0,cy,d*.1,'wood',{rz:a}); });
  k.cyl(r*.2,r*.2,d*.25,0,cy,d*.15,'brass',{rx:PI/2}); });
p('setd_cannon','함포','floor','iron deck cannon on wooden carriage',[1.5,.9,.8],function(k,w,h,d){
  k.box(w*.64,h*.24,d*.62,w*.08,h*.3,0,'wood'); k.box(w*.34,h*.2,d*.62,w*.22,h*.5,0,'wood');
  [-.12,.3].forEach(function(x){ [-1,1].forEach(function(s){ k.cyl(h*.2,h*.2,d*.14,w*x,h*.2,s*d*.4,'woodD',{rx:PI/2,seg:12}); k.cyl(h*.06,h*.06,d*.17,w*x,h*.2,s*d*.4,'metal',{rx:PI/2}); }); });
  k.cyl(h*.17,h*.23,w*.84,-w*.07,h*.72,0,'#3a3f46',{rz:PI/2+.03,sz:Math.min(1,d*.5/(h*.46))}); k.torus(h*.19,h*.045,-w*.46,h*.73,0,'dark',{ry:PI/2,sx:zs(h*.235,d)}); k.sphere(Math.min(h*.11,d*.3),w*.39,h*.7,0,'dark'); });
p('setd_rope_coil','감아 둔 밧줄','floor','coiled thick ship rope',[.9,.35,.9],function(k,w,h,d){
  G.each(4,function(i){ k.torus(w*(.4-i*.025),w*.06,0,h*(.14+i*.22),0,i%2?'#c4a85a':'#a8904c',{rx:PI/2,sy:d/w,sz:Math.min(1,h*.14/(w*.06))}); }); k.box(w*.35,h*.14,d*.08,w*.3,h*.1,d*.4,'#c4a85a',{ry:-.3}); });

// ── 동굴·던전
p('setd_cave_wall','동굴 암벽','back','rough natural cave rock wall',[9,4.4,.8],function(k,w,h,d){
  k.box(w,h,d*.2,0,h/2,-d*.4,'#4a443e',{edge:false});
  for(var j=0;j<4;j++) G.each(7,function(i,t){ var rx=w*(.07+k.rand()*.035), ry=h*(.11+k.rand()*.05), x=Math.max(-w/2+rx,Math.min(w/2-rx,t*w+(j%2?w*.06:-w*.02))); ell(k,x,Math.max(ry*.8,Math.min(h-ry,h*(.12+j*.25))),-d*.06,rx,ry,d*(.22+k.rand()*.2),pick(k,['#6a6058','#7a7068','#584e48']),{seg:6}); }); });
p('setd_cave_side','동굴 옆 암벽','left','cave side rock wall with outcrops',[4,4.2,.9],function(k,w,h,d){
  k.box(w,h,d*.2,0,h/2,-d*.4,'#4a443e',{edge:false});
  for(var j=0;j<4;j++) G.each(4,function(i,t){ var rx=w*(.12+k.rand()*.05), ry=h*(.12+k.rand()*.05), x=Math.max(-w/2+rx,Math.min(w/2-rx,t*w+(j%2?w*.08:-w*.04))); ell(k,x,Math.max(ry*.8,Math.min(h-ry,h*(.12+j*.25))),-d*.06,rx,ry,d*(.22+k.rand()*.2),pick(k,['#6a6058','#7a7068','#584e48']),{seg:6}); }); });
p('setd_cave_exit','동굴 출구 빛','back','bright cave exit opening with daylight',[3,3.2,1.2],function(k,w,h,d){
  k.poly([[-w*.34,0],[w*.34,0],[w*.37,h*.45],[w*.2,h*.74],[-w*.04,h*.84],[-w*.28,h*.66],[-w*.36,h*.34]],d*.1,0,0,d*.28,'#e8f4f8',{glow:true});
  k.poly([[-w*.34,0],[-w*.1,h*.2],[w*.05,h*.12],[w*.18,h*.24],[w*.34,0]],d*.05,0,0,d*.36,'#8ab47a');
  [[-.41,.15],[-.42,.45],[-.33,.73],[-.1,.9],[.17,.85],[.36,.62],[.43,.33],[.41,.09]].forEach(function(q){ ell(k,w*q[0],h*q[1],d*.26,w*.09,h*.1,d*.22,pick(k,['#4a423c','#5a5048']),{seg:6}); });
  k.light(0,h*.4,d,1,8); });
p('setd_cave_floor','동굴 돌바닥','floor','rough rocky cave floor',[10,.08,9],function(k,w,h,d){
  k.box(w,h*.4,d,0,h*.2,0,'#6e665c',{edge:false}); G.each(36,function(i){ var r=w*(.012+k.rand()*.025); ell(k,w*(k.rand()-.5)*.93,h*.5,d*(k.rand()-.5)*.93,r,h*(.25+k.rand()*.22),r*.8,pick(k,['#857c70','#5a524a','#7a7064']),{seg:6,edge:false}); }); });
p('setd_flag_floor','판석 바닥','floor','large stone flagstone floor',[10,.06,9],function(k,w,h,d){
  k.box(w,h*.3,d,0,h*.15,0,'#4e4a46',{edge:false}); for(var j=0;j<7;j++) for(var i=0;i<7;i++){ var cw=w/7, x=-w/2+cw*(i+.5)+(i>0&&i<6?(j%2?cw*.14:-cw*.14):0); k.box(cw*(i>0&&i<6?.95:.7),h*.45,d/7*.94,x,h*.5,d*((j+.5)/7-.5),pick(k,['#8a847a','#96908a','#7c766e']),{edge:false}); } });
p('setd_stone_back','성 안 돌벽','back','stone block interior wall',[9,4,.3],function(k,w,h,d){
  k.box(w,h,d*.25,0,h/2,-d*.37,'#4a4642',{edge:false}); blocks(k,w,h,d*.6,0,7,n(w/1.3,3,9),['#8a847a','#9a948a','#78726a']); k.box(w,h*.035,d,0,h*.018,0,'#5e5850'); });
p('setd_stone_side','성 안 돌 옆벽','left','stone block side wall with buttress',[4,3.8,.4],function(k,w,h,d){
  k.box(w,h,d*.2,0,h/2,-d*.4,'#4a4642',{edge:false}); blocks(k,w,h,d*.45,-d*.1,7,n(w/1.1,3,7),['#827c72','#928c82','#706a62']); k.box(w*.14,h,d*.9,0,h/2,d*.05,'#a09a90'); k.box(w*.18,h*.05,d,0,h*.025,d*.0,'#5e5850'); });
p('setd_dark_arch','어두운 통로 아치','back','stone archway into dark dungeon passage',[2.6,3.2,.7],function(k,w,h,d){
  k.box(w*.68,h*.62,d*.1,0,h*.31,-d*.1,'#141218'); k.cyl(w*.34,w*.34,d*.1,0,h*.62,-d*.1,'#141218',{rx:PI/2,sz:(h*.27)/(w*.34),seg:20});
  [-1,1].forEach(function(s){ G.each(5,function(i){ k.box(w*(i%2?.15:.17),h*.118,d*.55,s*w*.41,h*(.062+i*.124),d*.05,i%2?'#a09a90':'#8a847a'); }); });
  G.each(7,function(i){ var a=PI*(i+.5)/7; k.box(w*.17,h*.1,d*.55,Math.cos(a)*w*.405,h*.62+Math.sin(a)*h*.32,d*.05,i===3?'#c4beb2':(i%2?'#a09a90':'#8a847a'),{rz:a-PI/2}); });
  [.1,.045].forEach(function(y,i){ k.box(w*(.66-i*.0),h*.04,d*(.4+i*.3),0,h*(.065-i*.043),d*(.0+i*.12),'#6a645c'); }); });
p('setd_boss_door','마수의 대문','back','huge iron boss door with demon face',[5,4.8,.7],function(k,w,h,d){
  [-1,1].forEach(function(s){ k.box(w*.14,h*.82,d,s*w*.43,h*.41,0,'#6a625c'); k.box(w*.18,h*.07,d,s*w*.41,h*.845,0,'#8a827a'); k.cyl(0,w*.06,h*.14,s*w*.43,h*.93,0,'#4a423e',{seg:4,sz:zs(w*.06,d)});
    k.box(w*.35,h*.7,d*.3,s*w*.178,h*.35,-d*.2,'#3a2e34'); [.12,.38,.62].forEach(function(y){ k.box(w*.34,h*.035,d*.1,s*w*.178,h*y,d*.0,'metal'); G.each(3,function(i,t){ k.sphere(w*.012,s*w*.178+t*w*.26,h*y,d*.07,'dark'); }); }); k.torus(w*.045,w*.011,s*w*.07,h*.28,d*.08,'brass'); });
  k.poly([[-w*.36,h*.7],[w*.36,h*.7],[w*.3,h*.84],[0,h*.99],[-w*.3,h*.84]],d*.5,0,0,-d*.1,'#4a3a40');
  ell(k,0,h*.76,d*.15,w*.12,h*.12,d*.3,'#b8b0a0'); [-1,1].forEach(function(s){ ell(k,s*w*.045,h*.78,d*.43,w*.025,h*.022,d*.08,'#ff3a2a',{glow:true}); k.poly([[0,0],[s*w*.2,h*.08],[s*w*.24,h*.19],[s*w*.15,h*.11],[0,h*.05]],d*.2,s*w*.08,h*.79,d*.2,'#d8d0bc'); });
  k.box(w*.1,h*.04,d*.1,0,h*.68,d*.35,'#8a8274'); k.light(0,h*.7,d,1,7); });
p('setd_boss_brazier','해골 화염대','floor','tall skull brazier with purple fire',[1,2.4,1],function(k,w,h,d){
  k.box(w*.7,h*.07,d*.7,0,h*.035,0,'#4a4248'); k.cyl(w*.13,w*.22,h*.5,0,h*.32,0,'#5a525a',{seg:6,sz:zs(w*.22,d)}); ell(k,0,h*.42,d*.18,w*.17,h*.075,d*.15,'#d8d0bc'); [-1,1].forEach(function(s){ k.sphere(w*.035,s*w*.06,h*.43,d*.33,'night'); });
  k.cyl(w*.48,w*.2,h*.14,0,h*.62,0,'#3a343c',{seg:8,sz:d/w}); [-1,1].forEach(function(s){ k.cyl(0,w*.05,h*.14,s*w*.4,h*.74,0,'#3a343c',{rz:-s*.35,seg:5,sz:zs(w*.05,d)}); });
  fire(k,0,h*.68,0,Math.min(w*.28,d*.28),h*.32,'#9a4ae0','#e4a4ff'); k.light(0,h*.85,d*.4,1.1,6); });
p('setd_boss_circle','붉은 마법진','floor','large glowing red boss summoning circle',[5,.1,5],function(k,w,h,d){ var s=d/w;
  [.49,.4,.17].forEach(function(r){ k.torus(w*r,w*.009,0,h*.65,0,'#ff4a3a',{rx:PI/2,sy:s,sz:Math.min(1,h*.3/(w*.009)),glow:true,seg:40}); });
  G.each(6,function(i){ var a=i*PI/3, b=a+PI*2/3; hline(k,Math.cos(a)*w*.4,Math.sin(a)*d*.4,Math.cos(b)*w*.4,Math.sin(b)*d*.4,d*.01,h*.65,h*.2,'#ff7a5a'); });
  G.each(12,function(i){ var a=i*PI/6; k.box(w*.035,h*.9,d*.035,Math.cos(a)*w*.445,h*.5,Math.sin(a)*d*.445,'#ffb48a',{ry:a,glow:true}); }); k.light(0,h*8,0,.9,6); });

// ── 유적·신전
p('setd_ruin_gate','덩굴 덮인 유적 문','floor','ancient ruined stone gateway with vines',[7,5,1.2],function(k,w,h,d){
  k.box(w*.96,h*.05,d,0,h*.025,0,'#8a8674'); [-1,1].forEach(function(s){ G.each(5,function(i){ k.box(w*(.15-(i%2)*.012),h*.135,d*.7,s*w*.32+(k.rand()-.5)*w*.012,h*(.12+i*.14),0,i%2?'#a8a28c':'#948e7a'); }); k.box(w*.19,h*.07,d*.8,s*w*.32,h*.775,0,'#b8b29c'); });
  k.box(w*.5,h*.12,d*.75,-w*.18,h*.87,0,'#a8a28c'); k.box(w*.3,h*.11,d*.7,w*.25,h*.855,0,'#948e7a',{rz:-.14}); k.box(w*.18,h*.08,d*.6,-w*.24,h*.96,0,'#b8b29c');
  [-.3,-.06,.3].forEach(function(x,i){ k.sphere(w*.022,w*x,h*.87,d*.4,i===1?'#7ae0d0':'#6a665a',{glow:i===1,sz:.4}); });
  [[-.38,.8,.4],[-.27,.82,.22],[.03,.82,.3],[.36,.8,.52],[.28,.5,.2]].forEach(function(q){ k.box(w*.012,h*q[2],d*.04,w*q[0],h*(q[1]-q[2]/2),d*.42,'#52703e'); G.each(3,function(i){ ell(k,w*q[0]+(i-1)*w*.015,h*(q[1]-q[2]*(i/3)),d*.43,w*.025,h*.025,d*.06,'#6f9a4a',{seg:6}); }); }); });
p('setd_colonnade','부서진 열주','floor','row of broken ancient columns',[6,4,1.2],function(k,w,h,d){
  k.box(w,h*.06,d,0,h*.03,0,'#948e7a'); [.94,.9,.52,.28].forEach(function(t,i){ var x=-w*.38+i*w*.253; k.box(w*.14,h*.05,d*.75,x,h*.085,0,'#a8a28c'); k.cyl(w*.047,w*.056,h*t-h*.16,x,(h*t+h*.06)/2,0,'#c4bea8',{seg:10,sz:d*.5/(w*.112)}); if(i<2) k.box(w*.14,h*.05,d*.72,x,h*(t-.02),0,'#a8a28c'); else k.cyl(0,w*.047,h*.07,x+w*.012,h*(t-.03),0,'#b8b29c',{seg:5,sz:zs(w*.047,d)}); });
  k.box(w*.4,h*.07,d*.65,-w*.254,h*.965,0,'#b8b29c'); k.box(w*.16,h*.09,d*.5,w*.43,h*.1,d*.22,'#a8a28c',{rz:.3}); });
p('setd_fallen_column','쓰러진 돌기둥','floor','toppled stone column segments',[3.4,.9,1],function(k,w,h,d){
  [[-.31,.3,0],[.02,.28,.03],[.33,.26,-.12]].forEach(function(q,i){ k.cyl(h*(q[1]+.1),h*(q[1]+.1),w*.29,w*q[0],h*(q[1]+.12),d*(i-1)*.08,i%2?'#b8b29c':'#c4bea8',{rz:PI/2+q[2]*Math.min(1,h*3/w),seg:10,sz:Math.min(1,d*.35/(h*.4))}); });
  k.box(w*.09,h*.9,d*.8,-w*.45,h*.45,0,'#a8a28c',{rz:.12}); G.each(5,function(i){ ell(k,w*(k.rand()-.5)*.8,h*.08,d*.36,w*.03,h*.1,d*.1,'#948e7a',{seg:5}); }); });
p('setd_stone_head','거대 석상 머리','floor','half buried colossal stone head',[2.4,2.6,1.8],function(k,w,h,d){
  k.box(w*.7,h*.72,d*.65,0,h*.38,-d*.05,'#a8a48e'); k.box(w*.82,h*.14,d*.74,0,h*.77,-d*.05,'#8a866f'); k.poly([[-w*.36,0],[w*.36,0],[w*.18,h*.16],[-w*.18,h*.16]],d*.6,0,h*.84,-d*.05,'#948f7a');
  [-1,1].forEach(function(s){ k.box(w*.17,h*.045,d*.06,s*w*.17,h*.56,d*.29,'#4a4a3e'); k.box(w*.23,h*.05,d*.12,s*w*.17,h*.65,d*.3,'#8a866f',{rz:s*.1}); k.box(w*.09,h*.26,d*.3,s*w*.4,h*.48,0,'#8a866f'); });
  k.poly([[-w*.09,0],[w*.09,0],[w*.035,h*.26],[-w*.035,h*.26]],d*.16,0,h*.34,d*.34,'#bcb8a2'); k.box(w*.28,h*.045,d*.06,0,h*.24,d*.29,'#5a5648'); [-1,1].forEach(function(s){ ell(k,s*w*.3,h*.05,d*.2,w*.2,h*.1,d*.3,'#6f8a4a',{seg:7}); }); ell(k,w*.14,h*.87,d*.18,w*.14,h*.06,d*.2,'#6f9a4a',{seg:7}); });
p('setd_rune_obelisk','룬 오벨리스크','floor','ancient obelisk with glowing runes',[1.2,3.8,1.2],function(k,w,h,d){
  k.box(w,h*.07,d,0,h*.035,0,'#8a8674'); k.box(w*.74,h*.06,d*.74,0,h*.1,0,'#a8a28c'); k.poly([[-w*.28,0],[w*.28,0],[w*.2,h*.74],[-w*.2,h*.74]],d*.5,0,h*.13,0,'#7a7a72'); k.poly([[-w*.2,0],[w*.2,0],[0,h*.13]],d*.5,0,h*.87,0,'#948e7a');
  G.each(6,function(i){ var y=h*(.22+i*.1), z=d*.27; k.box(w*(i%2?.2:.1),h*.018,d*.02,0,y,z,'#7ae0d0',{glow:true}); k.box(w*.035,h*.05,d*.02,(i%2?-1:1)*w*.06,y+h*.025,z,'#7ae0d0',{glow:true}); }); k.light(0,h*.5,d,.7,4); });
p('setd_temple_front','고대 신전 정면','floor','classical temple facade with columns and pediment',[12,7.4,3],function(k,w,h,d){
  [0,1,2].forEach(function(i){ k.box(w*(1-i*.05),h*.045,d*(1-i*.14),0,h*(.0225+i*.045),-d*i*.07,i%2?'#d8d0bc':'#c4bca8'); });
  k.box(w*.76,h*.52,d*.2,0,h*.39,-d*.38,'#a89e8a'); k.box(w*.15,h*.34,d*.05,0,h*.3,-d*.26,'#2a2420');
  G.each(6,function(i){ var x=-w*.39+i*w*.156; k.cyl(w*.026,w*.031,h*.49,x,h*.38,d*.1,'#ece4d0',{seg:10}); k.box(w*.08,h*.03,d*.24,x,h*.15,d*.1,'#d8d0bc'); k.box(w*.085,h*.035,d*.26,x,h*.635,d*.1,'#d8d0bc'); });
  k.box(w*.9,h*.09,d*.58,0,h*.695,-d*.1,'#e0d8c4'); k.box(w*.92,h*.02,d*.62,0,h*.75,-d*.1,'#b8ae98'); G.each(11,function(i,t){ k.box(w*.022,h*.05,d*.03,t*w*.86,h*.695,d*.2,'#a89e8a'); });
  G.gable(k,w*.92,h*.23,d*.55,h*.76,'#e8e0cc',0,-d*.1); k.poly([[-w*.32,0],[w*.32,0],[0,h*.155]],d*.04,0,h*.785,d*.19,'#c4b8a0'); k.torus(h*.035,h*.01,0,h*.85,d*.23,'brass'); k.sphere(w*.015,0,h*.975,d*.1,'brass'); });
p('setd_guardian_statue','수호 여신상','floor','winged guardian goddess statue on pedestal',[2,3.8,1.2],function(k,w,h,d){
  k.box(w*.62,h*.05,d,0,h*.025,0,'#b8ae98'); k.box(w*.48,h*.2,d*.75,0,h*.15,0,'#d8d0bc'); k.box(w*.58,h*.04,d*.85,0,h*.27,0,'#b8ae98');
  k.cyl(w*.1,w*.19,h*.34,0,h*.46,0,'#e8e2d4',{seg:8,sz:zs(w*.19,d)}); k.cyl(w*.12,w*.095,h*.15,0,h*.7,0,'#e8e2d4',{seg:8,sz:zs(w*.12,d)}); ell(k,0,h*.84,0,w*.085,h*.055,d*.14,'#e8e2d4');
  [-1,1].forEach(function(s){ k.poly([[0,0],[s*w*.22,h*.16],[s*w*.39,h*.31],[s*w*.34,h*.1],[s*w*.37,h*.02],[s*w*.22,-h*.03],[s*w*.24,-h*.13],[s*w*.08,-h*.09]],d*.1,s*w*.07,h*.65,-d*.22,'#d0c8b4'); G.bar(k,s*w*.12,h*.74,0,h*.62,w*.045,d*.16,'#dcd6c6'); });
  k.box(w*.025,h*.5,d*.04,0,h*.6,d*.24,'brass'); k.box(w*.12,h*.018,d*.05,0,h*.68,d*.25,'brass'); k.torus(w*.1,w*.014,0,h*.94,-d*.05,'brass',{sy:.7}); });

// ── 마탑·마법
p('setd_mage_tower','마탑','floor','tall wizard tower with turrets and crystal',[7,14,4],function(k,w,h,d){ var z=d/w;
  k.cyl(w*.28,w*.34,h*.1,0,h*.05,0,'#8a847a',{seg:12,sz:z}); k.cyl(w*.17,w*.25,h*.5,0,h*.34,0,'#c4bcac',{seg:12,sz:z}); k.cyl(w*.25,w*.18,h*.05,0,h*.61,0,'#8a847a',{seg:12,sz:z}); k.cyl(w*.17,w*.17,h*.13,0,h*.69,0,'#d4ccbc',{seg:12,sz:z}); k.cyl(0,w*.27,h*.19,0,h*.845,0,'#4a3a86',{seg:12,sz:z});
  [-1,1].forEach(function(s){ var x=s*w*.34; G.bar(k,s*w*.18,h*.34,x,h*.44,w*.07,0,'#8a847a'); k.cyl(w*.085,w*.06,h*.15,x,h*.495,0,'#c4bcac',{seg:8,sz:z}); k.cyl(0,w*.13,h*.13,x,h*.635,0,'#4a3a86',{seg:8,sz:z}); k.box(w*.04,h*.035,d*.04,x,h*.51,d*.15,'light',{glow:true}); });
  k.box(w*.13,h*.09,d*.04,0,h*.045,d*.34,'woodD'); k.torus(w*.065,w*.014,0,h*.09,d*.355,'#6a625a',{arc:PI});
  [[0,.2,.235],[-.06,.34,.205],[.06,.45,.19]].forEach(function(q){ k.box(w*.05,h*.045,w*.04,w*q[0],h*q[1],w*q[2]*z*1.0,'light',{glow:true}); });
  [-.08,0,.08].forEach(function(x){ k.box(w*.04,h*.06,d*.03,w*x,h*.69,w*.17*z*(x?.9:1),'#7ac8ff',{glow:true}); });
  k.cyl(0,w*.035,h*.035,0,h*.975,0,'#8ad4ff',{seg:6,glow:true}); k.cyl(w*.035,0,h*.03,0,h*.944,0,'#5aa8e0',{seg:6,glow:true}); k.torus(w*.38,w*.008,0,h*.78,0,'#8ad4ff',{rx:PI/2+.2,sy:z,glow:true,seg:36}); k.light(0,h*.8,d,1,12); });
p('setd_rune_ring','공중 마법진','air','floating vertical magic rune circle',[2.6,2.6,.2],function(k,w,h,d){ var s=h/w;
  [.48,.38,.16].forEach(function(r){ k.torus(w*r,w*.008,0,h*.5,0,'#8ad4ff',{sy:s,glow:true,seg:36}); }); G.each(3,function(i){ var a=i*PI*2/3+PI/2; G.bar(k,Math.cos(a)*w*.38,h*.5+Math.sin(a)*h*.38,Math.cos(a+PI*2/3)*w*.38,h*.5+Math.sin(a+PI*2/3)*h*.38,Math.min(w,h)*.012,0,'#b4e4ff'); G.bar(k,Math.cos(a+PI)*w*.38,h*.5+Math.sin(a+PI)*h*.38,Math.cos(a+PI*5/3)*w*.38,h*.5+Math.sin(a+PI*5/3)*h*.38,Math.min(w,h)*.012,0,'#b4e4ff'); });
  G.each(12,function(i){ var a=i*PI/6; k.box(w*.025,h*.05,d*.3,Math.cos(a)*w*.43,h*.5+Math.sin(a)*h*.43,0,'#e0f4ff',{rz:a,glow:true}); }); });
p('setd_arcane_still','마법 증류 장치','floor','large glass arcane distiller with glowing flasks',[2.2,2.2,.9],function(k,w,h,d){
  k.box(w,h*.06,d,0,h*.03,0,'woodD'); k.box(w*.28,h*.2,d*.6,-w*.3,h*.16,0,'stone'); fire(k,-w*.3,h*.06,d*.2,Math.min(w*.04,d*.15),h*.12);
  ell(k,-w*.3,h*.46,0,w*.17,h*.19,d*.36,'#5ad08a',{seg:14,glow:true}); k.cyl(w*.035,w*.035,h*.25,-w*.3,h*.74,0,'#c4dce4',{sz:zs(w*.035,d)}); G.bar(k,-w*.3,h*.86,w*.02,h*.95,h*.025,0,'brass'); G.bar(k,w*.02,h*.95,w*.06,h*.72,h*.025,0,'brass');
  G.each(5,function(i){ k.torus(w*.09,w*.014,w*.06,h*(.45+i*.058),0,'#b4d4ee',{rx:PI/2,sy:Math.min(1,d/w*1.5)}); }); k.cyl(w*.1,w*.1,h*.36,w*.06,h*.24,0,'#c4486a',{sz:zs(w*.1,d)});
  G.bar(k,w*.06,h*.45,w*.34,h*.5,h*.018,0,'brass'); k.cyl(w*.04,w*.14,h*.3,w*.35,h*.21,0,'#5a8ae0',{glow:true,sz:zs(w*.14,d)}); k.cyl(w*.035,w*.035,h*.16,w*.35,h*.44,0,'#c4dce4',{sz:zs(w*.035,d)}); k.torus(w*.1,w*.012,w*.35,h*.72,0,'brass'); k.box(w*.012,h*.62,d*.04,w*.47,h*.37,0,'brass'); k.light(-w*.2,h*.5,d,.8,4); });
p('setd_rune_board','마법식 흑판','back','blackboard covered with magic circle diagrams',[2.6,1.8,.15],function(k,w,h,d){
  k.box(w,h,d*.4,0,h/2,-d*.3,'woodD'); k.box(w*.92,h*.86,d*.2,0,h/2,0,'#24342e');
  var r=Math.min(w*.17,h*.28); k.torus(r,r*.03,-w*.22,h*.54,d*.16,'#e4f0e8'); k.torus(r*.65,r*.025,-w*.22,h*.54,d*.17,'#e4f0e8'); G.each(3,function(i){ k.box(r*1.8,r*.035,d*.04,-w*.22,h*.54,d*.18,'#e4f0e8',{rz:i*PI/3}); });
  G.each(6,function(i){ k.box(w*(.14+k.rand()*.18),h*.016,d*.04,w*.2+w*(k.rand()-.5)*.08,h*(.77-i*.1),d*.16,i%3?'#e4f0e8':'#ffd878'); });
  [[.37,.2],[.08,.18]].forEach(function(q){ k.box(w*.13,h*.2,d*.03,w*q[0],h*q[1]+h*.03,d*.2,'paper',{rz:(k.rand()-.5)*.3}); k.sphere(Math.min(w*.012,d*.15),w*q[0],h*q[1]+h*.13,d*.28,'red'); }); k.box(w*.9,h*.03,d,0,h*.07,0,'wood'); });
p('setd_float_books','떠다니는 마법책','air','floating open magic books',[2.4,1.4,.8],function(k,w,h,d){
  [[-.35,.28,.2,'#8a3a3a'],[.05,.72,-.25,'#3a5a8a'],[.34,.34,.35,'#4a6a3a'],[-.2,.84,.4,'#7a5a8a'],[.38,.82,-.15,'#a87a3a']].forEach(function(q,i){ var x=w*q[0], y=h*q[1], z=d*(i%3-1)*.25;
    [-1,1].forEach(function(s){ var a=q[2]+s*.32; k.box(w*.11,h*.035,d*.42,x+s*w*.052*Math.cos(q[2]),y+s*w*.052*Math.sin(q[2])+w*.014,z,q[3],{rz:a}); k.box(w*.095,h*.03,d*.38,x+s*w*.048*Math.cos(q[2]),y+s*w*.048*Math.sin(q[2])+w*.014+h*.035,z,'paper',{rz:a}); }); });
  G.each(7,function(i){ k.sphere(Math.min(w,h)*.018,w*(k.rand()-.5)*.8,h*(.1+k.rand()*.8),d*.1,'#b4e4ff',{glow:true,seg:6}); }); });
p('setd_grand_shelf','천장까지 닿는 서가','back','towering library bookcase with two tiers',[3.6,5.4,.6],function(k,w,h,d){
  k.box(w,h,d*.1,0,h/2,-d*.45,'#4a2c1a'); [-1,0,1].forEach(function(s){ k.box(w*.04,h,d*.8,s*w*.48,h/2,-d*.1,'woodD'); });
  for(var j=0;j<=7;j++){ var y=h*(.015+j*.138); k.box(w,h*.018,d*.72,0,y,-d*.1,'wood'); if(j<7) [-1,1].forEach(function(s){ G.each(7,function(i,t){ var bh=h*(.075+k.rand()*.038); k.box(w*.052,bh,d*.45,s*w*.24+t*w*.42,y+h*.009+bh/2,-d*.12,pick(k,['#8a3a3a','#3a5a8a','#4a6a3a','#d8c8a4','#a87a3a','#5a3a6a'])); }); }); }
  k.box(w,h*.03,d,0,h*.985,0,'brass'); k.box(w,h*.025,d*.95,0,h*.44,d*.0,'brass'); });
p('setd_aisle_shelf','서가 옆줄','floor','long side bookshelf receding into room',[.8,3.8,3.6],function(k,w,h,d){
  k.box(w*.84,h*.94,d*.94,0,h*.47,0,'#4a2c1a'); [-.5,0,.5].forEach(function(z){ k.box(w,h*.97,d*.05,0,h*.485,z*d*.94,'woodD'); }); k.box(w,h*.04,d,0,h*.97,0,'brass');
  [-1,1].forEach(function(s){ for(var j=0;j<5;j++){ var y=h*(.04+j*.185); k.box(w*.1,h*.02,d*.94,s*w*.45,y,0,'wood'); G.each(7,function(i,t){ var bh=h*(.1+k.rand()*.05); k.box(w*.08,bh,d*.105,s*w*.43,y+h*.01+bh/2,t*d*.86,pick(k,['#8a3a3a','#3a5a8a','#4a6a3a','#d8c8a4','#a87a3a'])); }); } });
  G.each(6,function(i,t){ var bh=h*(.08+k.rand()*.07); k.box(w*.6,bh,d*.02,0,h*(.1+(i%3)*.28),d*.495,i%2?'#a87a3a':'#3a5a8a'); }); });

// ── 투기장
p('setd_arena_stand','투기장 관중석','floor','colosseum wall with arched gates and spectators',[16,6.4,2.4],function(k,w,h,d){
  k.box(w,h*.36,d*.3,0,h*.18,d*.2,'#c8b48c'); k.box(w,h*.035,d*.36,0,h*.375,d*.22,'#e0cca4');
  [-.36,-.18,.18,.36].forEach(function(x){ k.box(w*.07,h*.17,d*.04,w*x,h*.085,d*.36,'night'); k.cyl(w*.035,w*.035,d*.04,w*x,h*.17,d*.36,'night',{rx:PI/2,sz:(h*.07)/(w*.035),seg:12}); });
  k.box(w*.13,h*.27,d*.04,0,h*.135,d*.36,'#2a2018'); G.each(6,function(i,t){ k.box(w*.006,h*.27,d*.03,t*w*.125,h*.135,d*.39,'metal'); }); [.08,.18].forEach(function(y){ k.box(w*.13,h*.012,d*.03,0,h*y,d*.4,'metal'); }); k.torus(w*.068,w*.01,0,h*.27,d*.37,'#a08c68',{arc:PI,sy:(h*.07)/(w*.068)});
  [0,1,2].forEach(function(j){ var y=h*(.39+j*.13), z=d*(.1-j*.22); k.box(w,h*.13,d*.22,0,y+h*.04,z-d*.04,j%2?'#b8a47c':'#a8946c'); G.each(14,function(i,t){ var x=t*w*.94+(j%2?w*.025:0), c=pick(k,['#a8483a','#3a5a8a','#4a6a3a','#d8c8a4','#7a5a8a']); k.box(w*.026,h*.055,d*.08,x,y+h*.132,z,c); k.sphere(h*.018,x,y+h*.178,z,'#d8a888',{seg:6}); }); });
  k.box(w,h*.12,d*.12,0,h*.83,-d*.44,'#c8b48c'); G.each(11,function(i,t){ k.box(w*.025,h*.12,d*.14,t*w*.95,h*.94,-d*.43,'#e0cca4'); }); [-.27,.09,-.09,.27].forEach(function(x){ k.poly([[-w*.018,0],[w*.018,0],[w*.018,-h*.17],[0,-h*.13],[-w*.018,-h*.17]],d*.03,w*x,h*.36,d*.39,'red'); }); });
p('setd_arena_side','투기장 옆 관중석','floor','side stands of arena receding in depth',[3,5,10],function(k,w,h,d){
  [-1,1].forEach(function(q){ k.box(w*.12,h*.34,d,q*w*.4,h*.17,0,'#c8b48c'); k.box(w*.2,h*.04,d,q*w*.4,h*.36,0,'#e0cca4'); });
  k.box(w*.76,h*.34,d*.98,0,h*.17,0,'#b8a47c'); k.box(w*.62,h*.18,d*.96,0,h*.46,0,'#a8946c'); k.box(w*.36,h*.18,d*.94,0,h*.62,0,'#b8a47c'); k.box(w*.2,h*.26,d,0,h*.84,0,'#c8b48c');
  [-1,1].forEach(function(q){ G.each(4,function(i,t){ k.box(w*.03,h*.18,d*.08,q*w*.47,h*.09,t*d*.9,'night'); }); G.each(8,function(i,t){ k.box(w*.09,h*.07,d*.035,q*w*.36,h*.59,t*d*.9,pick(k,['#a8483a','#3a5a8a','#4a6a3a','#d8c8a4'])); k.sphere(h*.025,q*w*.36,h*.65,t*d*.9,'#d8a888',{seg:6}); }); });
  G.each(7,function(i,t){ k.box(w*.24,h*.07,d*.06,0,h*.965,t*d*.9,'#e0cca4'); }); });
p('setd_arena_weapons','모래에 꽂힌 무기','floor','broken weapons and shield stuck in sand',[2,1.2,1],function(k,w,h,d){
  G.bar(k,-w*.34,0,-w*.22,h*.9,w*.04,0,'metal'); G.bar(k,-w*.28,h*.82,-w*.12,h*.78,w*.03,d*.04,'brass'); G.bar(k,-w*.2,h*.82,-w*.18,h*.98,w*.025,0,'woodD');
  G.bar(k,w*.12,0,w*.42,h*.96,w*.022,-d*.2,'woodD'); k.poly([[-w*.04,0],[w*.04,0],[0,h*.14]],d*.04,w*.42,h*.88,-d*.2,'metal');
  var r=Math.min(w*.17,h*.2,d*.4); k.cyl(r,r,d*.07,w*.1,h*.22,d*.1,'red',{rx:PI/2-.35,seg:12}); k.cyl(r*.3,r*.3,d*.1,w*.1,h*.22,d*.14,'brass',{rx:PI/2-.35});
  k.box(w*.4,h*.05,d*.08,-w*.28,h*.03,d*.3,'metal',{ry:.4*Math.min(1,d*1.6/w)*Math.min(1,d*1.6/w)}); [-.45,.4].forEach(function(x){ ell(k,w*x,0,d*.2,w*.07,h*.07,d*.2,'#c4b07c'); }); });

// ── 마왕성
p('setd_demon_castle','마왕의 성','floor','dark demon lord castle with spiked towers',[17,12,4],function(k,w,h,d){
  k.poly([[-w*.5,0],[w*.5,0],[w*.39,h*.14],[w*.27,h*.2],[-w*.25,h*.2],[-w*.4,h*.12]],d,0,0,0,'#2c2430');
  k.box(w*.52,h*.24,d*.6,0,h*.3,0,'#3a303e'); G.each(11,function(i,t){ k.cyl(0,w*.014,h*.055,t*w*.5,h*.447,d*.28,'#241e2a',{seg:4}); });
  [[-.37,.5,.045],[-.22,.66,.055],[-.09,.76,.045],[0,.86,.075],[.1,.72,.045],[.23,.62,.055],[.38,.46,.045]].forEach(function(q,i){ var x=w*q[0], th=h*q[1], r=w*q[2], z=d*(i===3?-.1:(i%2?.18:.02));
    k.cyl(r*.8,r,th-h*.14,x,(th+h*.14)/2,z,i%2?'#443848':'#342a3a',{seg:6,sz:d*.35/(r*2)}); k.cyl(r*1.15,r*.8,h*.025,x,th,z,'#241e2a',{seg:6,sz:d*.35/(r*2)}); k.cyl(0,r*.95,h-th>h*.2?h*.2:h-th,x,th+(h-th>h*.2?h*.1:(h-th)/2),z,'#221a2c',{seg:6,sz:d*.35/(r*2)});
    [-1,1].forEach(function(s){ k.cyl(0,r*.2,h*.09,x+s*r*.95,th+h*.045,z,'#221a2c',{rz:-s*.35,seg:4}); });
    k.box(r*.4,h*.045,d*.03,x,th-h*.07,z+d*.18,'#ff3a2a',{glow:true}); if(th>h*.6) k.box(r*.35,h*.035,d*.03,x,th-h*.18,z+d*.185,'#ff6a3a',{glow:true}); });
  k.box(w*.09,h*.14,d*.04,0,h*.25,d*.31,'#ff4a2a',{glow:true}); k.torus(w*.05,w*.012,0,h*.32,d*.32,'#18121e',{arc:PI,sy:.8}); G.each(5,function(i,t){ k.box(w*.006,h*.15,d*.02,t*w*.085,h*.255,d*.34,'dark'); });
  [-.17,.17].forEach(function(x){ k.box(w*.025,h*.07,d*.03,w*x,h*.31,d*.31,'#ff3a2a',{glow:true}); }); k.light(0,h*.25,d,1.2,15); });
p('setd_lava_crack','용암 균열','floor','glowing lava fissure in the ground',[3,.2,4],function(k,w,h,d){
  G.each(7,function(i,t){ var x=Math.sin(i*2.1)*w*.18; k.box(w*(.26-Math.abs(t)*.2),h*.2,d*.165,x,h*.15,t*d*.92,'#ff6a1a',{ry:Math.cos(i*2.1)*.45,glow:true}); k.box(w*.07,h*.1,d*.12,x,h*.3,t*d*.92,'#ffd04a',{ry:Math.cos(i*2.1)*.45,glow:true});
    [-1,1].forEach(function(s){ ell(k,x+s*w*(.2+k.rand()*.1),h*.5,t*d*.9,w*(.07+k.rand()*.05),h*(.25+k.rand()*.24),d*.065,'#2a2226',{seg:5}); }); }); k.light(0,h*3,0,.9,5); });
p('setd_demon_spike','마계 가시 기둥','floor','jagged black thorn spikes with red glow',[2,3,1.2],function(k,w,h,d){
  [[0,1,.17,0],[-.24,.65,.14,.3],[.25,.72,.13,-.28],[-.4,.34,.1,.5],[.4,.4,.1,-.45]].forEach(function(q,i){ var th=h*q[1]*.96; k.cyl(0,w*q[2],th,w*q[0],th/2,d*(i%2?.18:-.08),i%2?'#3a2e40':'#2a2230',{rz:q[3]*.45*Math.min(1,w*1.5/h),seg:5,sz:Math.min(1,d*.3/(w*q[2]))}); });
  [[-.08,.26],[.14,.18],[.02,.45]].forEach(function(q){ k.sphere(w*.025,w*q[0],h*q[1],d*.3,'#ff3a2a',{glow:true,seg:6}); }); ell(k,0,h*.03,0,w*.42,h*.05,d*.45,'#2a2226'); });
p('setd_gargoyle_post','가고일 석주','floor','gargoyle statue on tall stone post',[1.4,2.8,.9],function(k,w,h,d){
  k.box(w*.55,h*.06,d,0,h*.03,0,'#3a343c'); k.box(w*.32,h*.52,d*.55,0,h*.32,0,'#5a525c'); k.box(w*.5,h*.06,d*.8,0,h*.61,0,'#3a343c');
  ell(k,0,h*.74,0,w*.16,h*.1,d*.28,'#7a727c'); ell(k,0,h*.86,d*.14,w*.13,h*.065,d*.24,'#7a727c'); [-1,1].forEach(function(s){ k.poly([[0,0],[s*w*.24,h*.18],[s*w*.4,h*.2],[s*w*.34,h*.06],[s*w*.36,-h*.03],[s*w*.2,-h*.01],[s*w*.14,-h*.1]],d*.1,s*w*.09,h*.76,-d*.2,'#4a424e'); k.cyl(0,w*.035,h*.11,s*w*.09,h*.945,d*.1,'#4a424e',{rz:-s*.4,seg:5}); k.sphere(w*.025,s*w*.05,h*.875,d*.37,'#ff3a2a',{glow:true,seg:6}); k.box(w*.09,h*.1,d*.2,s*w*.13,h*.67,d*.25,'#6a626c'); }); });

// ── 이공간
p('setd_float_island','떠 있는 섬','air','floating rock island with grass and crystal',[4,3.4,2.4],function(k,w,h,d){
  k.cyl(w*.46,w*.33,h*.14,0,h*.59,0,'#8a7090',{seg:8,sz:d/w}); k.cyl(w*.33,w*.14,h*.24,-w*.02,h*.4,0,'#6a547a',{seg:7,sz:d/w}); k.cyl(w*.15,0,h*.28,w*.01,h*.14,0,'#54406a',{seg:6,sz:d/w}); k.cyl(w*.485,w*.47,h*.06,0,h*.69,0,'#6ac4a4',{seg:8,sz:d/w});
  k.box(w*.025,h*.14,d*.04,-w*.24,h*.78,0,'#e8e0f4'); ell(k,-w*.24,h*.89,0,w*.13,h*.1,d*.2,'#f4a4d4'); k.cyl(0,w*.07,h*.25,w*.16,h*.84,0,'#8ae4ff',{seg:5,glow:true}); k.cyl(0,w*.045,h*.15,w*.29,h*.79,d*.1,'#b4a4ff',{seg:5,glow:true});
  k.box(w*.025,h*.5,d*.03,w*.36,h*.43,d*.3,'#b4e4ff',{glow:true}); [[-.36,.28],[.28,.16],[-.2,.06]].forEach(function(q){ k.sphere(w*.04,w*q[0],h*q[1],0,'#6a547a',{seg:5}); }); });
p('setd_float_stairs','허공의 계단','floor','floating staircase leading into void',[3.6,3.4,1.4],function(k,w,h,d){
  G.each(10,function(i){ var t=i/9; k.box(w*.13,h*.045,d*(.85-t*.3),-w*.43+t*w*.86,h*(.025+t*.95),Math.sin(i*.5)*d*.05,i%2?'#e8e4f8':'#c4bce8',{ry:(i%3-1)*.07}); k.box(w*.09,h*.008,d*(.8-t*.3),-w*.43+t*w*.86,h*(.002+t*.95)+h*.0,Math.sin(i*.5)*d*.05,'#8ae4ff',{glow:true}); }); });
p('setd_void_door','홀로 선 이계의 문','floor','lone freestanding door glowing in void',[2,3.4,1],function(k,w,h,d){
  [0,1].forEach(function(i){ k.box(w*(1-i*.2),h*.04,d*(1-i*.25),0,h*(.02+i*.04),0,i?'#c4bce8':'#8a80b4'); });
  k.box(w*.58,h*.72,d*.06,0,h*.44,-d*.05,'#f4f0ff',{glow:true}); [-1,1].forEach(function(s){ k.box(w*.09,h*.74,d*.2,s*w*.335,h*.45,0,'#3a2e5a'); }); k.box(w*.76,h*.06,d*.22,0,h*.845,0,'#3a2e5a'); k.poly([[-w*.4,0],[w*.4,0],[0,h*.12]],d*.18,0,h*.875,0,'#54407a');
  k.poly([[0,0],[w*.3,h*.05],[w*.3,h*.67],[0,h*.72]],d*.06,-w*.29,h*.08,d*.26,'#6a54a4'); k.sphere(w*.035,-w*.04,h*.43,d*.33,'brass'); k.light(0,h*.45,d,1.2,7); });
p('setd_void_shards','떠도는 결정 파편','air','drifting geometric crystal shards and cubes',[3,2.4,1],function(k,w,h,d){
  var C=['#8ae4ff','#f4a4d4','#b4a4ff','#fff0a4'], r=Math.min(w,h);
  [[-.4,.25,.09],[-.2,.74,.13],[.04,.3,.07],[.22,.82,.09],[.38,.42,.14],[-.36,.88,.06],[.18,.12,.06]].forEach(function(q,i){ var s=r*q[2], x=w*q[0], y=h*q[1], z=d*(i%3-1)*.25;
    if(i%2) k.box(s,s,Math.min(s,d*.4),x,y,z,C[i%4],{rz:.6+i,ry:.5,glow:true}); else { k.cyl(0,s*.55,s,x,y+s*.5,z,C[i%4],{seg:4,glow:true}); k.cyl(s*.55,0,s,x,y-s*.5,z,C[(i+1)%4],{seg:4,glow:true}); } }); });
p('setd_void_eye','공허의 고리와 눈','air','giant surreal eye inside floating rings',[5,5,1],function(k,w,h,d){ var s=h/w;
  k.torus(w*.47,w*.015,0,h*.5,0,'#b4a4ff',{sy:s,glow:true,seg:44}); k.torus(w*.38,w*.008,0,h*.5,d*.1,'#f4a4d4',{sy:s*.55,rz:.5*Math.min(1,s*s),glow:true,seg:36}); k.torus(w*.38,w*.008,0,h*.5,d*.1,'#8ae4ff',{sy:s*.55,rz:-.5*Math.min(1,s*s),glow:true,seg:36});
  k.poly([[-w*.3,0],[-w*.15,h*.12],[0,h*.16],[w*.15,h*.12],[w*.3,0],[w*.15,-h*.12],[0,-h*.16],[-w*.15,-h*.12]],d*.1,0,h*.5,d*.2,'#f4f0ff',{glow:true});
  k.cyl(w*.1,w*.1,d*.1,0,h*.5,d*.28,'#7a3ac4',{rx:PI/2,sz:s,glow:true,seg:24}); ell(k,0,h*.5,d*.36,w*.035,h*.085,d*.1,'night'); k.sphere(Math.min(w*.015,d*.08),w*.035,h*.55,d*.4,'paper',{glow:true}); });
p('setd_void_floor','이공간 빛무늬 바닥','floor','glowing geometric lines on otherworld floor',[7,.1,7],function(k,w,h,d){
  [.49,.34,.2].forEach(function(r,i){ k.torus(w*r,w*.006,0,h*.6,0,['#b4a4ff','#8ae4ff','#f4a4d4'][i],{rx:PI/2,sy:d/w,sz:Math.min(1,h*.3/(w*.006)),glow:true,seg:i?6*(i+1):40}); });
  G.each(8,function(i){ var a=i*PI/4; hline(k,Math.cos(a)*w*.35,Math.sin(a)*d*.35,Math.cos(a)*w*.48,Math.sin(a)*d*.48,d*.008,h*.5,h*.3,'#e0d8ff'); k.box(w*.04,h,d*.04,Math.cos(a+PI/8)*w*.27,h*.5,Math.sin(a+PI/8)*d*.27,'#8ae4ff',{ry:a,glow:true}); }); });

// ───── 장면
if(!window.bgScenes) return;
var SB=window.bgScenes, D=SB.dsl, F=D.F, B=D.B, L=D.L, R=D.R, A=D.A, ON=D.ON, GR=D.GR, X=D.X, room=D.room, out=D.out;
var CAT='판타지·이세계';
function S(no,nm,k,rm,put,cam){ SB.add({cat:CAT, no:no, id:'s'+('00'+no).slice(-3), n:nm, k:k, room:rm, put:put, cam:cam}); }

S(76,'마을 외곽 평원',['마을 외곽 평원','마을 외곽','외곽 평원','평원'],out('grass','day','mountain'),[
  F('setd_country_road',0,5),F('setd_rail_fence',-4.4,7),F('setd_rail_fence',5.2,10),F('fan_signpost',2.4,5.4),
  F('fan_thatch_hut',-9,22),F('fan_timber_house',-3.6,28),F('fan_timber_house',5,30),F('fan_thatch_hut',9.5,24),F('water_windmill',11,27),
  F('tree_oak',-9,15),F('fan_haystack',5,13),F('fan_cart_goods',-5,12),
  X(['plant_grass_tuft','plant_daisy','plant_clover_patch'],7,-6,-2,4,12),X(['plant_grass_tuft','plant_dandelion'],6,2,6,4,12),A('water_cloud_cumulus',-9,8,28),A('water_cloud_cumulus',10,9,32)]);
S(77,'숲길',['숲길','숲속 길','오솔길'],out('dirt','day','forest'),[
  F('setd_country_road',0,5),F('tree_oak',-5.4,10),F('tree_chestnut',5.4,11),F('nat_pine',-4,13),F('tree_fir',4.2,15),F('tree_oak',-7,18),F('tree_chestnut',7,19),F('nat_pine',-4,21),F('tree_fir',4.4,23),
  F('tree_trunks_row',-8,26),F('tree_trunks_row',8,27),F('tree_trunks_row',0,34),F('fan_signpost',-2.4,6),F('nat_log',3,7.4),F('tree_stump_sprout',-3.4,8),
  X(['plant_fern','plant_shrub_wild','plant_grass_tuft'],8,-6,-2.2,4,15),X(['plant_fern','plant_shrub_wild','nat_mushrooms'],8,2.2,6,4,15),A('tree_branch_overhead',-3,3.4,8),A('tree_branch_side',3.4,3.6,9)]);
S(78,'깊은 숲속',['깊은 숲속','깊은 숲','원시림','숲 깊은'],out('grass','cloudy','forest'),[
  F('setd_root_arch',0,14),F('tree_giant_trunk',-4.6,9),F('tree_giant_trunk',5,10.5),F('tree_redwood',-9,22),F('tree_redwood',9,23),F('tree_redwood',-4,28),F('tree_redwood',4.4,30),F('tree_forest_dense',0,34),F('tree_twisted',-7,16),
  F('tree_roots_exposed',-3.4,6.6),F('plant_shroom_glow',2.8,5.6),F('plant_shroom_glow',-2.4,10),F('plant_moss_rock',3.8,8),
  X(['plant_fern','plant_curl_ferns','plant_shrub_wild'],8,-6,-2.4,4,13),X(['plant_fern','plant_fern','plant_shroom_log'],7,2.4,6,4,13),A('plant_hanging_vines',-2.6,2.8,8),A('plant_hanging_vines',3,3,11),A('water_fireflies',0,1.8,9),A('tree_branch_overhead',2.6,3.6,7)]);
S(79,'숲속 공터',['숲속 공터','공터','숲 속 공터'],out('grass','day','forest'),[
  F('tree_oak',-7.4,13),F('tree_birch',7,12),F('nat_round_tree',-4.6,19),F('tree_chestnut',5,20),F('tree_oak',0,25),F('tree_grove_mixed',-10,26),F('tree_grove_mixed',10,27),F('tree_birch',-10,18),F('nat_pine',10,18),
  F('nat_stump',-2.4,7),F('rock_flat',3.4,9),F('nat_log',-3.4,10),F('plant_shroom_ring',2.2,5.4),F('nat_flower_bed',-2.8,5),
  X(['plant_daisy','plant_grass_tuft','plant_clover_patch'],8,-5,5,9,16),X(['plant_shrub_round','plant_fern'],6,-9,9,15,19),A('water_leaves_air',2,2.4,9),A('tree_branch_overhead',-3.2,3.5,7)]);
S(80,'야영지',['야영지','야영','숙영지','노숙'],out('dirt','night','forest'),[
  F('setd_cook_tripod',.2,6),F('setd_canvas_tent',-4,9),F('setd_canvas_tent',4.4,11),F('nat_log',-2.2,5.2),F('nat_log',2.6,7.2),F('setd_bedroll',2.4,4.6),F('fan_cart_goods',-1.4,13),F('fan_weapon_barrel',-5.6,7.6),F('barrel',5,7),F('crate',5.6,8),F('water_firewood',-3.6,12),
  X(['nat_pine','tree_fir'],5,-14,-5,13,24),X(['nat_pine','tree_fir'],5,5,14,13,24),F('tree_forest_conifer',0,30),X(['plant_grass_tuft','poly_rocks'],4,-7,7,9,13),A('water_crescent_moon',7,7,24),A('water_fireflies',-4,1.4,10)]);
S(81,'강가',['강가','강변','냇가'],out('grass','day','mountain'),[
  F('setd_river',0,12),F('water_stone_bridge',7,20),F('tree_poplar',-9,20),F('nat_willow',-7,9.5),F('nat_round_tree',6,24),F('nat_round_tree',-4,26),
  F('rock_pebble_patch',-2.6,8),F('rock_pebble_patch',2.2,9.4),F('water_reeds',-4,8),F('water_reeds',4.6,8.4),F('rock_round',3.4,5.6),F('water_driftwood',-3,5.4),F('plant_cattail',5.6,10),
  X(['plant_grass_tuft','plant_daisy','plant_silver_grass'],7,-6,-2.4,4,9),X(['plant_grass_tuft','rock_cluster_low'],5,2.4,6,4,8),A('water_cloud_cumulus',-6,8,28)]);
S(82,'호숫가',['호숫가','호수','호반'],out('grass','sunset','mountain'),[
  F('setd_lake',0,13.6),F('water_dock',2.4,9),F('setd_rowboat',5,11.4),F('nat_willow',-6.4,10),F('water_reeds',-4.4,11.6),F('plant_cattail',-2.6,12.4),F('water_cattails',6.6,12.6),
  F('rock_seat',-3,6.4),F('water_firewood',-5.4,7),F('tree_fir',-14,28),F('tree_fir',-10,30),F('tree_grove_pine',10,30),F('nat_round_tree',15,26),
  X(['plant_grass_tuft','plant_dandelion','plant_daisy'],8,-6,-2,4,10),X(['plant_grass_tuft','rock_cluster_low'],5,2.6,6,4,8),A('water_cloud_stratus',-6,7,28)]);
S(83,'산악 지대',['산악 지대','산악','고산','산맥'],out('dirt','day','mountain'),[
  F('rock_mt_peaks',-5,30),F('rock_mt_snow',9,36),F('rock_cliff_tiers',-9,15),F('rock_cliff_strata',8.4,17),F('rock_spire',5,13),F('rock_precipice',0,24),
  F('setd_mountain_post',-3,7),F('setd_mountain_post',3.8,10),F('rock_boulder_field',0,18),F('rock_jagged',3.4,6.4),F('rock_cairn_wish',-4.4,10),F('tree_pine_lean',-6,12),F('nat_pine',6.6,11),
  X(['rock_cluster_low','poly_rocks','plant_grass_tuft'],6,-6,-2,4,12),X(['rock_angular','rock_cluster_low','plant_grass_tuft'],5,2.2,6,4,12),A('water_cloud_cumulus',-9,7,26),A('water_cloud_stratus',6,9,30)]);
S(84,'설원',['설원','눈 덮인 벌판','눈 벌판','빙원'],out('snow','snowing','mountain'),[
  F('rock_mt_snow',-8,34),F('water_snow_pine',-5,10),F('tree_fir_snow',6,13),F('tree_winter_snow_bare',-7,17),F('water_snow_pine',-3,24),F('tree_fir_snow',3,28),F('water_snow_pine',10,22),F('tree_fir_snow',-12,25),
  F('water_footprints',.4,4.6),F('water_snow_bank',-4.4,8),F('water_snow_bank',5,9.4),F('rock_snowy',3,7),F('water_sled',-2.6,5.4),F('rock_ice_spikes',5.4,15),F('fan_signpost',2.6,11),
  X(['water_snow_pile','rock_snow_drift'],5,-7,7,10,20),A('water_snow_air',-2,1.4,7),A('water_snow_air',3,2.2,11)]);
S(85,'사막',['사막','사구','모래 언덕','모래벌판'],out('sand','day','none'),[
  F('rock_dunes',-6,30),F('rock_dunes',10,36),F('rock_dune',-8,17),F('rock_dune',8.6,20),F('rock_mesa',9,32),F('setd_buried_ruin',-4.6,13),F('setd_beast_bones',4.4,10),
  F('plant_saguaro',-5.4,9),F('plant_barrel_cactus',-3,6.4),F('rock_sand_ripples',0,7),F('rock_cluster_low',3,5.4),F('plant_tumbleweed',-2.4,10),F('tree_date_palm',9,26),F('rock_hoodoo',-10,23),
  X(['rock_pebble_patch','rock_sand_ripples'],4,-7,7,9,20),A('water_sun',7,7,24)]);
S(86,'늪지대',['늪지대','늪','습지','소택지'],out('dirt','cloudy','forest'),[
  F('setd_swamp_pool',-3.4,6),F('setd_swamp_pool',3.8,9),F('setd_swamp_pool',-2,14),F('setd_swamp_pool',5.4,17),F('setd_plank_walk',1,5),
  F('setd_swamp_tree',-6,11),F('setd_swamp_tree',6.4,13),F('tree_mangrove',-8,19),F('tree_haunted',8,22),F('setd_swamp_tree',-2,25),F('tree_mangrove',3,27),
  F('nat_dead_tree',-10,16),F('water_cattails',2.6,5),F('water_cattails',-5,8),F('water_reeds',6,10.6),F('nat_log',-5.4,13),F('plant_shroom_glow',3,7.4),
  X(['plant_cattail','water_reeds','plant_moss_patch'],7,-7,7,10,20),A('plant_hanging_vines',-3.4,2.8,9),A('water_fireflies',2.6,1.2,9)]);
S(87,'해안가',['해안가','해안','해안선','갯바위'],out('sand','day','sea'),[
  F('rock_cliff_strata',-12,20),F('rock_sea_stack',7,24),F('rock_sea_arch',12,30),F('water_surf',-3,13),F('water_surf',3.4,15),F('water_waves',-4,19),F('water_waves',5,21),
  F('setd_tide_rocks',-5,10),F('setd_tide_rocks',5.4,9),F('setd_rowboat',-3,8),F('water_driftwood',3,6),F('water_conch',-1.8,4.2),F('water_shells',2,4),F('rock_pebble_patch',-3,5.6),F('water_mooring_post',-5.6,7.6),
  X(['plant_silver_grass','plant_grass_tuft'],5,-8,-4,5,10),A('water_cloud_cumulus',-8,8,30),A('water_cloud_flock',9,9,34)]);
S(88,'항구 도시',['항구 도시','항구','항만','부두','선착장'],out('stone','day','sea'),[
  F('setd_harbor_house',-7,13),F('setd_harbor_house',-9,18.5),F('setd_harbor_house',-12,25),F('setd_harbor_house',-5.6,28),F('setd_sail_ship',8,19),F('setd_sail_ship',1,40),F('water_lighthouse',14,40),
  F('setd_dock_crane',4.6,12),F('setd_net_rack',-4.2,8),F('fan_market_stall',-5,10.6),F('water_mooring_post',3,7),F('water_mooring_post',4.4,10),F('barrel',3.6,5.6),F('barrel',4.4,6),F('crate',3,5),F('setd_rope_coil',-2.4,4.8),F('crate',-4,6),F('fan_cart_goods',-2.8,14),
  A('water_cloud_cumulus',6,9,30)]);
S(89,'선박 갑판',['선박 갑판','갑판','범선','배 위'],out('deck','day','sea'),[
  F('setd_ship_mast',0,12),F('setd_deck_rail',-4.1,16),F('setd_deck_rail',4.1,16),F('setd_deck_rail_side',-5.4,7.8),F('setd_deck_rail_side',5.4,7.8),
  F('setd_ship_wheel',-2.8,8.4),F('setd_cannon',3.8,7),F('setd_cannon',3.8,10.4),F('barrel',-4,6),F('barrel',-4.4,7),F('crate',-3.6,11),F('crate',-4.4,11.4),F('setd_rope_coil',2.4,5),F('setd_rope_coil',-2,11.4),F('water_anchor',4,14),
  A('water_cloud_cumulus',-10,8,30),A('water_cloud_cumulus',11,7,34)]);
S(90,'자연 동굴',['자연 동굴','동굴','동굴 속','동굴 안'],room(10,4.5,4.4),[
  F('setd_cave_floor',0,6.8),B('setd_cave_wall',0,0),B('setd_cave_exit',-.8,0),L('setd_cave_side',8,0),R('setd_cave_side',8,0),
  F('dun_stalagmites',-3.2,8.4),F('dun_stalagmites',3.2,7),F('rock_stalagmite',2.4,9),F('water_puddle',1,5.4),F('rock_angular',-2.8,5),F('dun_cave_crystals',3,5),F('poly_rocks',-2.4,9.4),
  A('dun_stalactites',-2.4,3,7),A('dun_stalactites',2.4,3.1,8.4),A('rock_stalactite',.4,3.2,5.6)]);
S(91,'지하 던전',['지하 던전','던전','지하 미궁','지하 감옥'],room(11,3.8,3.8),[
  F('setd_flag_floor',0,7),B('setd_stone_back',0,0),B('setd_dark_arch',0,0),L('setd_stone_side',8.4,0),R('setd_stone_side',8.4,0),
  B('cas_wall_torch',-2.1,1.4),B('cas_wall_torch',2.1,1.4),B('dun_chains',-3,.9),B('dun_spider_web',3,2),
  F('dun_cell_bars',-2.6,9),F('dun_broken_pillar',2.8,8.4),F('dun_bone_pile',-2,5.6),F('dun_treasure_chest',2.2,5.4),F('dun_rubble',-2.8,7.2),F('water_puddle',.8,4.6),L('cas_wall_torch',6.6,1.4),R('cas_wall_torch',6.6,1.4)]);
S(92,'던전 보스룸',['던전 보스룸','보스룸','보스 방','던전 보스','최심부'],room(13,6,5.4),[
  F('setd_flag_floor',-1,8),F('setd_flag_floor',1,9),B('setd_stone_back',-1.5,0),B('setd_stone_back',1.5,0),B('setd_boss_door',0,0),L('setd_stone_side',11,0),R('setd_stone_side',11,0),
  B('cas_banner_long',-4.2,1.6),B('cas_banner_long',4.2,1.6),F('setd_boss_circle',0,8),F('setd_boss_brazier',-2.8,10.4),F('setd_boss_brazier',2.8,10.4),F('setd_boss_brazier',-4,7),F('setd_boss_brazier',4,7),
  F('cas_pillar',-5,10),F('cas_pillar',5,10),F('dun_bone_pile',-3,5.6),F('dun_bone_pile',3.4,8.6),F('dun_rubble',4,5.4),F('dun_treasure_chest',-4.4,11.6)]);
S(93,'고대 유적',['고대 유적','유적','고대 폐허'],out('grass','day','forest'),[
  F('setd_ruin_gate',0,16),F('setd_colonnade',-8,13),F('setd_colonnade',8.4,17),F('setd_stone_head',4.4,10),F('setd_rune_obelisk',-4,9),F('setd_fallen_column',-3,6.6),F('dun_ruined_wall',-9,22),F('dun_ruined_wall',6,24),
  F('rock_flag_path',0,7),F('dun_rubble',3,6),F('plant_moss_rock',-5,6.4),F('tree_banyan',12,24),F('tree_oak',-13,24),
  X(['plant_fern','plant_grass_tuft','plant_shrub_wild'],7,-7,-2,4,14),X(['plant_fern','plant_grass_tuft','rock_cluster_low'],6,2,7,4,14),A('plant_hanging_vines',-3.6,3,12)]);
S(94,'고대 신전',['고대 신전','신전'],out('stone','day','mountain'),[
  F('setd_temple_front',0,21),F('setd_guardian_statue',-5.4,14),F('setd_guardian_statue',5.4,14),F('arc_column_greek',-4.4,9),F('arc_column_greek',4.4,9),F('east_brazier',-2.6,8),F('east_brazier',2.6,8),F('rock_flag_path',0,6),F('rock_flag_path',0,12),
  F('setd_fallen_column',4,6),F('nat_pine',-13,22),F('tree_cypress',-9,18),F('tree_cypress',9,18),F('tree_cypress',-10,25),F('tree_cypress',10,25),F('plant_planter_urn',-3.4,5.6),
  A('water_cloud_cumulus',-9,10,30),A('water_cloud_cumulus',10,11,34)]);
S(95,'마탑 외부',['마탑 외부','마탑','마법탑','마법사의 탑'],out('grass','sunset','mountain'),[
  F('setd_mage_tower',0,28),F('setd_country_road',0,6),F('setd_country_road',0,16.5),F('cas_crystal',-3.6,11),F('cas_crystal',3.6,11),F('cas_wall',-8,24),F('cas_wall',8,24),F('setd_rune_obelisk',-5.6,16),F('setd_rune_obelisk',5.6,16),
  F('tree_cypress',-12,22),F('tree_cypress',12,22),F('nat_pine',-9,13),F('tree_fir',10,14),F('fan_signpost',2.6,6.4),
  X(['plant_grass_tuft','plant_lavender','plant_shrub_round'],6,-7,-2.4,4,12),X(['plant_grass_tuft','plant_lavender','rock_cluster_low'],5,2.4,7,4,12),A('setd_rune_ring',-8,7,22),A('rock_round',7.4,8,24),A('setd_float_books',5,5,18),A('water_cloud_stratus',-9,12,34)],{horizon:560,fov:75});
S(96,'마법 연구실',['마법 연구실','마법 실험실','마도 연구실','마법사의 연구실','연금술 공방'],room(9,4.8,3.8),[
  F('setd_flag_floor',0,6),B('setd_stone_back',0,0),L('setd_stone_side',7.6,0),R('setd_stone_side',7.6,0),
  B('fan_potion_shelf',-3.2,0),B('setd_rune_board',0,1.1),B('cas_library_ladder',3.2,0),F('setd_arcane_still',-2.6,6.6),F('cas_alchemy_table',2.6,5.8),F('cas_cauldron',.4,7.4),F('cas_spell_table',0,4.6),
  F('cas_spellbook_stand',-1.5,5),F('table',-2.6,4),ON('cas_orb_stand'),F('prop_books_stack',3.4,4),F('prop_telescope',3.8,7.6),A('setd_float_books',-1.6,2.3,6),A('cas_chandelier',.6,2.8,6),L('cas_wall_torch',7,1.4),R('cas_wall_torch',7,1.4)]);
S(97,'대형 마법 도서관',['대형 마법 도서관','마법 도서관','마도서관','마법 서고','대도서관'],room(14,6.2,5.6),[
  F('setd_flag_floor',-1.4,8),F('setd_flag_floor',1.4,9),B('setd_grand_shelf',-4.3,0),B('setd_grand_shelf',0,0),B('setd_grand_shelf',4.3,0),L('setd_grand_shelf',11.6,0),R('setd_grand_shelf',11.6,0),
  F('setd_aisle_shelf',-5,8),F('setd_aisle_shelf',5,8),F('cas_spell_table',0,8),F('cas_crystal',0,11.4),F('sch_student_desk',-2.6,6),ON('prop_books_stack'),F('sch_student_desk',2.6,6),ON('cas_orb_stand'),F('sch_globe',3,10),F('cas_spellbook_stand',-2.6,10),F('prop_books_stack',-3.4,4.6),
  A('setd_float_books',-2.2,3,9),A('setd_float_books',2.4,3.8,11),A('setd_float_books',1.8,2.2,6),A('cas_chandelier',-2.4,4,10),A('cas_chandelier',2.4,4,8)]);
S(98,'원형 투기장',['원형 투기장','투기장','콜로세움','검투장'],out('sand','day','none'),[
  F('setd_arena_stand',0,22),F('setd_arena_side',-8.6,12),F('setd_arena_side',8.6,12),F('setd_arena_stand',-15,26),F('setd_arena_stand',15,26),
  F('setd_arena_weapons',-3,7),F('setd_arena_weapons',3.4,10),F('fan_weapon_barrel',-4.4,11),F('fan_street_brazier',-3.6,17),F('fan_street_brazier',3.6,17),F('dun_rubble',4,7),F('rock_sand_ripples',0,6),F('rock_pebble_set',1.8,4.4),
  A('water_cloud_cumulus',-9,10,34),A('water_cloud_cumulus',9,11,34)]);
S(99,'마왕성',['마왕성','마왕의 성','마왕','마계'],out('dirt','night','mountain'),[
  F('setd_demon_castle',0,25),F('setd_gargoyle_post',-3.6,11),F('setd_gargoyle_post',3.6,11),F('setd_lava_crack',-5,7),F('setd_lava_crack',5.4,9),F('setd_lava_crack',-7.4,16),F('setd_lava_crack',8,17),
  F('setd_demon_spike',-7,11),F('setd_demon_spike',7,12.4),F('setd_demon_spike',-10,19),F('setd_demon_spike',10.4,20),F('tree_haunted',-12,23),F('nat_dead_tree',12,22),F('rock_flag_path',0,7),F('rock_flag_path',0,14),F('dun_bone_pile',-3,6),
  X(['rock_cluster_spikes','rock_lava','rock_cluster_low'],5,-8,-3,5,15),X(['rock_lava','rock_cluster_low'],4,3,8,5,15),A('water_lightning',-9,8,26),A('water_full_moon',9,11,32),A('water_cloud_rain',-6,12,30)],{horizon:540,fov:75});
S(100,'초현실적인 이공간',['초현실적인 이공간','이공간','아공간','이차원','차원의 틈'],out('water','night','none'),[
  F('setd_void_floor',0,6),F('setd_void_door',-.2,14),F('setd_float_stairs',-5,11),F('setd_float_stairs',7,19),F('cas_crystal',4,9),F('rock_flag_path',0,9),F('tree_crystal',-9,20),F('plant_crystal_flower',-3,6),F('plant_crystal_flower',3.4,5.6),
  A('setd_void_eye',0,5,24),A('setd_float_island',-7,3.4,16),A('setd_float_island',7.4,2.6,15),A('setd_float_island',-10,8,28),A('setd_float_island',11,7.4,30),A('setd_void_shards',-3,2.4,8),A('setd_void_shards',3.6,3.4,11),A('setd_rune_ring',4.4,1.2,13),A('water_stars',-6,9,24)],{horizon:480,fov:75});
})();
