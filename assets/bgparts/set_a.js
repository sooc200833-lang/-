/* 장면 배경 세트 A: 현대 학원물 25곳. 새 부품(seta_) + 장면. scenes.js, scenes_more.js 뒤에 불러온다. */
(function(){
"use strict";
var G=window.BGH, PI=G.PI, n=G.n, p=G.pack('장면 소품');
var WHITE='#ffffff', GLASS='#8fb4c4', BRICK='#a8644a', BLUE='#3a5a8a';

// 창이 줄지은 건물 벽: 앞면 z 위치에 cols×rows
function windows(k,x0,x1,y0,y1,z,t,cols,rows,frame){ var cw=(x1-x0)/cols, rh=(y1-y0)/rows;
  for(var j=0;j<rows;j++){ for(var i=0;i<cols;i++) k.box(cw*.74,rh*.56,t,x0+cw*(i+.5),y0+rh*(j+.5),z,GLASS);
    k.box(x1-x0,rh*.05,t,(x0+x1)/2,y0+rh*(j+.5),z+t*.6,frame||'paper',{edge:false});
    k.box(x1-x0,rh*.07,t*1.8,(x0+x1)/2,y0+rh*(j+.17),z+t*.4,frame||'paper'); } }
// 앞뒤 두께를 따로 정하는 막대, 앞뒤로 납작하게 만드는 비율
function bar(k,x1,y1,x2,y2,t,dz,z,c){ var dx=x2-x1, dy=y2-y1; k.box(Math.sqrt(dx*dx+dy*dy),t,dz,(x1+x2)/2,(y1+y2)/2,z,c,{rz:Math.atan2(dy,dx)}); }
function fz(r,dz){ return Math.min(1,dz/r); }
// 바닥 선
function line(k,lw,ld,x,z,h,c){ k.box(lw,h*.7,ld,x,h*.35,z,c||WHITE,{edge:false}); }
function ring(k,R,t,x,z,h,c,o){ var q={rx:PI/2,sy:o&&o.sy||1,sz:(h*.35)/t,seg:30}; if(o&&o.arc){ q.arc=o.arc; if(o.rz) q.rz=o.rz; } k.torus(R,t,x,h*.4,z,c||WHITE,q); }
// 모니터
function monitor(k,x,y,z,mw,mh,md,screen){ k.box(mw,mh*.78,md*.35,x,y+mh*.61,z,'dark'); k.box(mw*.9,mh*.66,md*.1,x,y+mh*.61,z+md*.22,screen||'#9ad0e8',{glow:true}); k.box(mw*.12,mh*.24,md*.3,x,y+mh*.12,z-md*.1,'metal'); k.box(mw*.42,mh*.05,md,x,y+mh*.025,z,'metal'); }

// ───── 학교 바깥
p('seta_school_building','학교 본관 건물','floor','three-story school building with clock tower',[18,11,2.6],function(k,w,h,d){
  k.box(w,h*.64,d*.7,0,h*.32,-d*.15,'#e4d8bc'); k.box(w*1.0,h*.035,d*.8,0,h*.66,-d*.1,BRICK);
  [-1,1].forEach(function(s){ windows(k,s<0?-w*.48:w*.13,s<0?-w*.13:w*.48,h*.04,h*.62,d*.215,d*.03,5,3,'#f4efe0'); });
  k.box(w*.22,h*.82,d*.85,0,h*.41,-d*.05,BRICK); k.poly([[-w*.13,0],[w*.13,0],[0,h*.12]],d*.9,0,h*.82,-d*.05,'#5a6470');
  k.box(w*.012,h*.06,d*.1,0,h*.96,-d*.05,'dark');
  k.cyl(h*.07,h*.07,d*.06,0,h*.72,d*.39,'paper',{rx:PI/2,seg:24}); k.box(h*.008,h*.05,d*.02,0,h*.742,d*.43,'dark'); k.box(h*.035,h*.008,d*.02,h*.015,h*.72,d*.43,'dark');
  windows(k,-w*.09,w*.09,h*.26,h*.62,d*.39,d*.03,3,2);
  k.box(w*.2,h*.035,d*.28,0,h*.225,d*.36,'stone'); k.box(w*.13,h*.18,d*.04,0,h*.09,d*.39,'night'); k.box(w*.006,h*.18,d*.03,0,h*.09,d*.43,'metal'); });
p('seta_school_wing','학교 별관 건물','floor','long low school classroom wing',[9,7,2],function(k,w,h,d){
  k.box(w,h*.93,d*.8,0,h*.465,-d*.1,'#d8cdb2'); k.box(w,h*.07,d,0,h*.965,0,BRICK);
  windows(k,-w*.47,w*.47,h*.05,h*.9,d*.32,d*.04,5,3,'#f4efe0');
  [-1,1].forEach(function(s){ k.box(w*.025,h*.93,d*.06,s*w*.487,h*.465,d*.32,BRICK); }); });
p('seta_school_gate','학교 정문','floor','school gate brick pillars and open sliding gate',[9,3,.8],function(k,w,h,d){
  [-1,1].forEach(function(s){
    k.box(w*.11,h*.86,d,s*w*.3,h*.43,0,BRICK); k.box(w*.13,h*.07,d,s*w*.3,h*.895,0,'stone'); k.sphere(h*.065,s*w*.3,h*.935,0,'paper',{seg:10});
    k.box(w*.05,h*.52,d*.06,s*w*.3,h*.52,d*.51,s<0?'dark':'paper'); G.each(4,function(i){ k.box(w*.022,h*.05,d*.03,s*w*.3,h*(.36+i*.11),d*.55,s<0?'brass':'dark'); });
    var x0=s*w*.36, x1=s*w*.5; [.16,.5,.66].forEach(function(y){ k.box(w*.14,h*.035,d*.15,(x0+x1)/2,h*y,-d*.2,'#4a5a50'); });
    G.each(6,function(i){ k.box(w*.006,h*.66,d*.1,x0+(x1-x0)*(i+.5)/6,h*.37,-d*.2,'#4a5a50'); });
    k.cyl(h*.04,h*.04,d*.2,x1-s*w*.02,h*.04,-d*.2,'dark',{rx:PI/2}); });
  line(k,w*.5,d*.12,0,0,h*.02,'metal'); });
p('seta_guard_booth','수위실','floor','small school security guard booth',[2,2.5,1.6],function(k,w,h,d){
  k.box(w*.9,h*.42,d*.9,0,h*.21,0,'#c8b89a'); k.box(w*.86,h*.38,d*.86,0,h*.61,0,GLASS);
  [-1,0,1].forEach(function(s){ k.box(w*.04,h*.4,d*.04,s*w*.42,h*.61,d*.43,'paper'); });
  [-1,1].forEach(function(s){ k.box(w*.04,h*.4,d*.04,s*w*.42,h*.61,-d*.43,'paper'); });
  k.box(w*.94,h*.06,d*.94,0,h*.83,0,'paper'); k.box(w,h*.09,d,0,h*.905,0,BLUE); k.box(w*.6,h*.05,d*.6,0,h*.975,0,'metal');
  k.box(w*.5,h*.03,d*.12,0,h*.43,d*.48,'woodD'); k.box(w*.4,h*.1,d*.03,0,h*.24,d*.47,'dark'); });
p('seta_entrance_porch','본관 현관','floor','school main entrance with canopy glass doors steps',[8,4.4,2],function(k,w,h,d){
  k.box(w,h,d*.25,0,h/2,-d*.375,'#ded2b6'); G.each(3,function(i){ k.box(w*(.78-i*.06),h*.035,d*(.5-i*.1),0,h*(.0175+i*.035),d*(.25-i*.05),'stone'); });
  k.box(w*.44,h*.52,d*.06,0,h*.365,-d*.22,'#6a8a9a'); G.each(5,function(i){ k.box(w*.012,h*.52,d*.05,w*.44*(i/4-.5),h*.365,-d*.18,'metal'); });
  k.box(w*.45,h*.02,d*.05,0,h*.48,-d*.17,'metal'); [-1,1].forEach(function(s){ k.box(w*.008,h*.1,d*.05,s*w*.025,h*.3,-d*.14,'dark');
    k.cyl(w*.026,w*.03,h*.57,s*w*.29,h*.385,d*.28,'paper',{sz:fz(w*.03,d*.12)}); windows(k,s<0?-w*.48:w*.33,s<0?-w*.33:w*.48,h*.18,h*.62,-d*.23,d*.04,2,2);
    windows(k,s<0?-w*.48:w*.06,s<0?-w*.06:w*.48,h*.76,h*.99,-d*.23,d*.04,3,1); });
  k.box(w*.68,h*.09,d*.75,0,h*.71,d*.06,BRICK); k.box(w*.7,h*.02,d*.8,0,h*.765,d*.07,'stone');
  k.box(w*.28,h*.055,d*.04,0,h*.71,d*.46,'paper'); G.each(5,function(i){ k.box(w*.022,h*.032,d*.02,w*(-.09+i*.045),h*.71,d*.49,'dark'); }); });
p('seta_flag_poles','국기 게양대','floor','three tall flagpoles with flags on base',[3,6,.5],function(k,w,h,d){
  k.box(w,h*.05,d,0,h*.025,0,'stone');
  [[-.38,.88,'#3a8a5a'],[0,.99,'paper'],[.38,.88,BLUE]].forEach(function(q){ var x=w*q[0], top=h*q[1]; k.cyl(w*.012,w*.018,top-h*.05,x,(top+h*.05)/2,0,'metal',{seg:8}); k.sphere(w*.022,x,top,0,'brass',{seg:8});
    k.box(w*.09,h*.11,d*.06,x+w*.055,top-h*.07,0,q[2]); if(q[1]>.9) k.cyl(h*.025,h*.025,d*.08,x+w*.055,top-h*.07,0,'red',{rx:PI/2}); }); });
p('seta_assembly_stand','운동장 조회대','floor','covered podium platform on school field',[5,3.2,2],function(k,w,h,d){
  k.box(w*.84,h*.32,d,0,h*.16,0,'stone'); k.box(w*.88,h*.035,d,0,h*.335,0,'paper');
  G.each(4,function(i){ k.box(w*.08,h*.08*(4-i),d*.5,-w*.46,h*.04*(4-i),d*(.25-i*.17),'#a09c92'); });
  [-1,1].forEach(function(s){ [-1,1].forEach(function(t){ k.cyl(w*.012,w*.012,h*.52,s*w*.38,h*.61,t*d*.38,'metal',{seg:8}); }); });
  k.poly([[-w*.5,0],[w*.5,0],[w*.38,h*.12],[-w*.38,h*.12]],d,0,h*.87,0,'#4a6a8a'); k.box(w*.6,h*.012,d*.04,0,h*.995,0,'paper');
  k.box(w*.14,h*.2,d*.2,0,h*.45,d*.2,'woodD'); k.box(w*.16,h*.025,d*.24,0,h*.56,d*.2,'woodL'); });
p('seta_track_lanes','육상 트랙','floor','red running track with white lanes',[14,.05,3],function(k,w,h,d){
  k.box(w,h*.4,d,0,h*.2,0,'#b0583c',{edge:false}); G.each(5,function(i){ line(k,w,d*.025,0,d*(i/4-.5)*.95,h); });
  G.each(4,function(i){ line(k,w*.006,d*.2,w*(-.3+i*.05),d*(.36-i*.237),h); }); });
p('seta_chain_fence','높은 철망 울타리','floor','tall chain link safety fence panel',[3,2.4,.15],function(k,w,h,d){
  [-1,1].forEach(function(s){ k.cyl(d*.32,d*.32,h,s*(w/2-d*.35),h/2,0,'metal',{seg:8}); });
  [.05,.52,.97].forEach(function(y){ k.box(w,h*.025,d*.4,0,h*y,0,'metal'); });
  var c=n(w/.25,6,16); G.each(c,function(i,t){ k.box(w*.006,h*.92,d*.15,t*w*.96,h*.51,0,'#7a828a',{edge:false}); });
  G.each(6,function(i){ k.box(w*.98,h*.006,d*.15,0,h*(.16+i*.14),0,'#7a828a',{edge:false}); }); });
p('seta_roof_house','옥상 출입구','floor','rooftop stairwell house with steel door',[3,3,2],function(k,w,h,d){
  k.box(w*.94,h*.9,d*.9,0,h*.45,-d*.05,'#c4bcaa'); k.box(w,h*.06,d,0,h*.93,0,'stone');
  k.box(w*.36,h*.66,d*.04,-w*.14,h*.33,d*.41,'metal'); k.box(w*.3,h*.6,d*.03,-w*.14,h*.32,d*.44,'#5a7078'); k.box(w*.12,h*.12,d*.02,-w*.14,h*.5,d*.47,GLASS); k.sphere(w*.022,-w*.04,h*.32,d*.47,'brass');
  k.box(w*.46,h*.04,d*.14,-w*.14,h*.7,d*.45,'stone'); k.box(w*.22,h*.16,d*.04,w*.24,h*.55,d*.42,GLASS); k.box(w*.015,h*.16,d*.03,w*.24,h*.55,d*.45,'paper');
  k.cyl(w*.02,w*.02,h*.9,w*.42,h*.45,d*.44,'metal',{seg:8}); k.cyl(w*.1,w*.1,h*.06,w*.2,h*.97,0,'metal'); });
p('seta_water_tank','옥상 물탱크','floor','rooftop water tank on steel legs',[2,3,2],function(k,w,h,d){
  [-1,1].forEach(function(s){ [-1,1].forEach(function(t){ k.box(w*.06,h*.36,d*.06,s*w*.36,h*.18,t*d*.36,'dark'); }); G.bar(k,-w*.36,h*.02,w*.36,h*.34,w*.025,s*d*.37,'dark'); });
  k.box(w*.9,h*.05,d*.9,0,h*.385,0,'metal'); k.cyl(w*.46,w*.46,h*.48,0,h*.65,0,'#d4c9a0',{sz:d/w,seg:20});
  [.48,.65,.82].forEach(function(y){ k.cyl(w*.48,w*.48,h*.02,0,h*y,0,'metal',{sz:d/w,seg:20}); }); k.cyl(w*.12,w*.46,h*.07,0,h*.925,0,'#b4a880',{sz:d/w,seg:20}); k.cyl(w*.1,w*.1,h*.04,0,h*.98,0,'metal'); });

// ───── 교실·복도
p('seta_class_window','교실 큰 창문','back','wide row of classroom sliding windows',[3.4,1.7,.14],function(k,w,h,d){
  k.box(w*.98,h*.9,d*.2,0,h*.52,-d*.35,'#b4d8ec',{glow:true});
  G.each(5,function(i){ k.box(w*.018,h*.94,d*.5,w*(i/4-.5)*.982,h*.53,-d*.1,'pale'); });
  [.07,.74,.985].forEach(function(y){ k.box(w,h*.03,d*.55,0,h*y,-d*.08,'pale'); }); k.box(w,h*.05,d,0,h*.025,0,'paper');
  G.each(4,function(i){ G.bar(k,w*(-.44+i*.25),h*.2,w*(-.36+i*.25),h*.5,w*.008,-d*.2,WHITE); }); });
p('seta_cubby_lockers','교실 뒤 사물함','back','low grid of classroom cubby lockers',[3.6,1.1,.45],function(k,w,h,d){
  G.cab(k,w,h,d,'metal','#a8bcc8',8,3,'dark'); });
p('seta_cleaning_corner','청소도구함','floor','cleaning cabinet with broom mop and bucket',[1.1,1.8,.5],function(k,w,h,d){
  k.box(w*.46,h,d*.8,-w*.27,h/2,-d*.1,'#8aa098'); k.box(w*.4,h*.92,d*.04,-w*.27,h/2,d*.32,'#a4b8b0'); G.each(3,function(i){ k.box(w*.24,h*.012,d*.03,-w*.27,h*(.82-i*.04),d*.35,'dark'); }); k.box(w*.03,h*.1,d*.05,-w*.12,h*.5,d*.36,'dark');
  [[.06,.17,'#e0b848'],[.3,.22,'woodL']].forEach(function(q){ bar(k,w*q[0],h*.12,w*(q[0]+.1),h*.86,w*.025,d*.06,-d*.2,'woodD'); k.poly([[-w*.09,0],[w*.09,0],[w*.03,h*.14],[-w*.03,h*.14]],d*.2,w*q[0],0,-d*.2,q[2]); });
  k.cyl(w*.16,w*.12,h*.18,w*.32,h*.09,d*.22,BLUE,{sz:fz(w*.16,d*.25)}); k.torus(w*.13,w*.012,w*.32,h*.18,d*.22,'metal',{arc:PI,sz:fz(w*.012,d*.03)}); });
p('seta_class_poster','학급 게시물 판','back','cork board covered with colorful notices',[2.6,1.3,.07],function(k,w,h,d){
  k.box(w,h,d*.4,0,h/2,-d*.3,'woodL'); k.box(w*.95,h*.9,d*.3,0,h/2,-d*.05,'#4a7a5a');
  var c=['paper','#f0d060','#e89090','#90b8e0','paper','#a8d890'];
  G.each(10,function(i){ var x=w*(-.38+(i%5)*.19), y=h*(i<5?.7:.3); k.box(w*.13,h*(.24+k.rand()*.1),d*.2,x,y,d*.2,c[(i*5)%6],{rz:(k.rand()-.5)*.16}); k.box(w*.018,h*.035,d*.2,x,y+h*.14,d*.4,'red'); }); });
p('seta_room_plate','교실 표찰','air','hanging classroom number sign',[.8,.4,.08],function(k,w,h,d){
  [-1,1].forEach(function(s){ k.box(w*.025,h*.35,d*.3,s*w*.3,h*.85,0,'metal'); }); k.box(w,h*.66,d,0,h*.34,0,BLUE); k.box(w*.86,h*.5,d*.1,0,h*.34,d*.52,'paper');
  k.box(w*.12,h*.26,d*.08,-w*.24,h*.34,d*.58,'dark'); k.box(w*.1,h*.05,d*.08,-w*.05,h*.34,d*.58,'dark'); k.box(w*.12,h*.26,d*.08,w*.16,h*.34,d*.58,'dark'); });
p('seta_hall_floor','복도 바닥 타일','floor','glossy corridor tile floor with center stripe',[3,.04,12],function(k,w,h,d){
  for(var i=0;i<4;i++) for(var j=0;j<14;j++) k.box(w/4*.97,h*.4,d/14*.97,w*((i+.5)/4-.5),h*.2,d*((j+.5)/14-.5),(i+j)%2?'#c8ccbc':'#b4bcae',{edge:false});
  line(k,w*.025,d,0,0,h,'#5a8a6a'); });
p('seta_stairs_up','올라가는 계단','floor','school staircase rising away with handrails',[2.6,3.2,3.4],function(k,w,h,d){
  var c=11, rise=h*.66;
  G.each(c,function(i){ var sh=rise*(i+1)/c, z=d/2-d*(i+.5)/c; k.box(w*.88,sh,d/c,0,sh/2,z,i%2?'#b8b4a8':'#a8a498'); k.box(w*.88,h*.012,d/c*.18,0,sh+h*.004,z+d/c*.4,'#d8a838'); });
  var a=Math.atan2(rise*(c-1)/c,d*(c-1)/c), len=d*.96/Math.cos(a);
  [-1,1].forEach(function(s){ [0,3,6,10].forEach(function(i){ var sh=rise*(i+1)/c, z=d/2-d*(i+.5)/c; k.box(w*.025,h*.28,w*.025,s*w*.47,sh+h*.13,z,'metal'); });
    k.box(w*.05,h*.04,len,s*w*.47,rise*.545+h*.27,0,'woodD',{rx:a}); k.box(w*.03,h*.025,len,s*w*.47,rise*.545+h*.13,0,'metal',{rx:a}); }); });
p('seta_stairs_side','층계 옆모습','back','upper stair flight seen from side with railing',[3.4,3,1.1],function(k,w,h,d){
  var c=9, rise=h*.66;
  G.each(c,function(i){ var x=w*((i+.5)/c-.5), top=rise*(i+1)/c; k.box(w/c,top,d*.9,x,top/2,-d*.05,i%2?'#b8b4a8':'#a8a498'); k.box(w/c*1.04,h*.025,d,x,top,0,'stone');
    k.box(w*.012,h*.28,d*.05,x,top+h*.14,d*.4,'metal'); });
  G.bar(k,-w*.47,rise/c+h*.28,w*.47,rise+h*.28,h*.04,d*.4,'woodD'); G.bar(k,-w*.47,h*.01,w*.47,rise*.88,h*.025,d*.43,'dark'); });
p('seta_floor_sign','층 안내 표지','back','wall floor number sign with arrow',[.8,.8,.05],function(k,w,h,d){
  k.box(w,h,d*.5,0,h/2,-d*.2,BLUE); k.box(w*.34,h*.08,d*.2,-w*.17,h*.78,d*.2,'paper'); k.box(w*.34,h*.08,d*.2,-w*.17,h*.58,d*.2,'paper'); k.box(w*.34,h*.08,d*.2,-w*.17,h*.38,d*.2,'paper'); k.box(w*.08,h*.45,d*.2,-w*.02,h*.58,d*.22,'paper');
  k.box(w*.08,h*.48,d*.2,w*.18,h*.58,d*.2,'paper'); k.box(w*.22,h*.07,d*.2,w*.25,h*.56,d*.22,'paper'); k.poly([[-w*.2,0],[0,-h*.09],[0,-h*.035],[w*.3,-h*.035],[w*.3,h*.035],[0,h*.035],[0,h*.09]],d*.2,-w*.05,h*.16,d*.2,'#f0d060'); });

// ───── 특별실
p('seta_teacher_desk','교사 책상','floor','teacher desk with monitor folders and partition',[1.6,1.25,.75],function(k,w,h,d){
  var top=h*.6; k.box(w,h*.05,d,0,top,0,'woodL'); k.box(w*.3,top,d*.85,w*.32,top/2,0,'metal'); [.22,.55,.82].forEach(function(y){ k.box(w*.24,top*.24,d*.03,w*.32,top*y,d*.44,'pale'); k.box(w*.08,h*.012,d*.04,w*.32,top*y,d*.47,'dark'); });
  [-1,1].forEach(function(s){ k.box(w*.035,top,d*.05,-w*.46,top/2,s*d*.4,'metal'); }); k.box(w*.62,top*.6,d*.04,-w*.15,top*.6,d*.2,'metal'); k.box(w,h*.3,d*.05,0,top+h*.17,-d*.45,'#8a9aa8');
  monitor(k,-w*.08,top+h*.025,-d*.18,w*.32,h*.32,d*.28);
  ['red',BLUE,'#d8a838','green','paper'].forEach(function(c,i){ k.box(w*.04,h*(.22+(i%2)*.03),d*.3,w*(.22+i*.047),top+h*(.135+(i%2)*.015),-d*.2,c); });
  k.box(w*.18,h*.07,d*.3,-w*.36,top+h*.06,-d*.05,'paper',{ry:.2}); k.cyl(w*.025,w*.025,h*.07,w*.12,top+h*.06,d*.18,'red'); k.surf(-w*.3,h*.7,d*.2,w*.15,d*.2); });
p('seta_schedule_board','교무 일정 칠판','back','large monthly schedule whiteboard grid',[2.6,1.4,.08],function(k,w,h,d){
  k.box(w,h,d*.4,0,h/2,-d*.3,'metal'); k.box(w*.95,h*.9,d*.2,0,h/2,-d*.05,WHITE); k.box(w*.95,h*.12,d*.15,0,h*.88,d*.08,BLUE);
  G.each(8,function(i){ k.box(w*.006,h*.75,d*.1,w*(i/7-.5)*.9,h*.43,d*.12,'dark',{edge:false}); }); G.each(6,function(i){ k.box(w*.9,h*.007,d*.1,0,h*(.07+i*.148),d*.14,'dark',{edge:false}); });
  G.each(10,function(i){ k.box(w*.075,h*.04,d*.1,w*(-.39+((i*3)%7)*.129),h*(.16+((i*2)%5)*.148),d*.22,['red',BLUE,'green'][i%3],{edge:false}); }); });
p('seta_exec_desk','교장 책상','floor','large executive desk with nameplate',[2.2,1,.95],function(k,w,h,d){
  var t=h*.09, top=h*.78; k.box(w,t,d,0,top-t/2,0,'woodD'); [-1,1].forEach(function(s){ k.box(w*.24,top-t,d*.85,s*w*.34,(top-t)/2,0,'wood'); k.box(w*.17,top*.55,d*.03,s*w*.34,top*.45,d*.43,'woodL'); });
  k.box(w*.46,top*.7,d*.06,0,top*.48,d*.32,'wood'); k.box(w*.32,top*.4,d*.03,0,top*.48,d*.37,'woodD');
  k.box(w*.28,h*.13,d*.09,0,top+h*.065,d*.34,'dark'); k.box(w*.22,h*.065,d*.02,0,top+h*.065,d*.4,'brass');
  k.box(w*.14,h*.12,d*.25,-w*.32,top+h*.06,-d*.1,'paper'); k.cyl(w*.012,w*.04,h*.2,w*.34,top+h*.1,-d*.1,'brass'); k.box(w*.14,h*.05,d*.18,w*.34,top+h*.195,-d*.1,'#2a5a3a'); k.surf(0,top,0,w*.45,d*.4); });
p('seta_exec_chair','높은 등받이 의자','floor','tall leather executive chair',[.8,1.45,.7],function(k,w,h,d){
  k.box(w*.7,h*.04,d*.14,0,h*.05,0,'dark'); k.box(w*.14,h*.04,d*.7,0,h*.05,0,'dark'); k.cyl(w*.06,w*.06,h*.27,0,h*.2,0,'metal'); k.box(w*.82,h*.1,d*.85,0,h*.36,d*.03,'#5a3028');
  k.box(w*.76,h*.6,d*.18,0,h*.7,-d*.34,'#5a3028'); k.box(w*.54,h*.12,d*.06,0,h*.9,-d*.22,'#6e4034'); [-1,1].forEach(function(s){ k.box(w*.12,h*.05,d*.6,s*w*.44,h*.52,0,'#42221c'); k.box(w*.06,h*.14,d*.08,s*w*.44,h*.43,d*.1,'dark'); }); });
p('seta_flag_stand','실내 깃발','floor','pair of indoor ceremonial flags on stands',[1,2.2,.45],function(k,w,h,d){
  [-1,1].forEach(function(s){ var x=s*w*.24; k.cyl(w*.14,w*.17,h*.04,x,h*.02,0,'brass',{sz:fz(w*.17,d*.45)}); k.cyl(w*.018,w*.018,h*.92,x,h*.49,0,'brass',{seg:8,sz:fz(w*.018,d*.08)}); k.sphere(w*.035,x,h*.97,0,'brass',{seg:8,sz:fz(w*.035,d*.15)});
    k.poly([[0,0],[s*w*.25,-h*.08],[s*w*.22,-h*.5],[s*w*.12,-h*.44],[0,-h*.48]],d*.2,x,h*.93,0,s<0?'paper':BLUE); k.cyl(w*.06,w*.06,d*.25,x+s*w*.11,h*.69,0,s<0?'red':'brass',{rx:PI/2}); }); });
p('seta_portrait_row','초상화 액자 줄','back','row of framed portraits on wall',[2.8,.65,.06],function(k,w,h,d){
  G.each(5,function(i){ var x=w*(i/4-.5)*.82; k.box(w*.16,h,d*.4,x,h/2,-d*.3,'woodD'); k.box(w*.13,h*.82,d*.3,x,h/2,-d*.02,'paper'); k.sphere(w*.027,x,h*.6,d*.1,i%2?'dark':'woodL',{sz:fz(w*.027,d*.3),seg:8}); k.poly([[-w*.045,0],[w*.045,0],[w*.025,h*.23],[-w*.025,h*.23]],d*.2,x,h*.12,d*.2,'#454c5a'); }); });
p('seta_height_scale','신장 체중계','floor','school height and weight measuring scale',[.6,2,.6],function(k,w,h,d){
  k.box(w,h*.05,d,0,h*.025,0,'metal'); k.box(w*.8,h*.012,d*.72,0,h*.056,d*.06,'dark'); k.box(w*.09,h*.9,d*.09,0,h*.5,-d*.35,'paper');
  G.each(12,function(i){ k.box(w*(i%2?.12:.2),h*.006,d*.02,w*.1,h*(.35+i*.05),-d*.29,'dark',{edge:false}); }); k.box(w*.5,h*.025,d*.45,0,h*.86,-d*.14,'metal'); k.box(w*.35,h*.1,d*.12,0,h*.55,-d*.28,BLUE); k.box(w*.25,h*.05,d*.02,0,h*.56,-d*.21,'#a8f0c0',{glow:true}); k.sphere(w*.08,0,h*.97,-d*.35,'metal',{seg:8}); });
p('seta_eye_chart','시력 검사표','back','eye test chart poster',[.65,1.2,.04],function(k,w,h,d){
  k.box(w,h,d*.5,0,h/2,-d*.2,WHITE);
  [[1,.86,.17],[2,.69,.12],[3,.54,.095],[4,.41,.075],[5,.3,.056],[5,.2,.045],[5,.11,.035]].forEach(function(q){ var c=q[0]; G.each(c,function(i){ var x=c>1?w*(i/(c-1)-.5)*.66:0, s=w*q[2]; k.box(s,h*q[2]*.55,d*.2,x,h*q[1],d*.15,'dark',{edge:false}); k.box(s*.55,h*q[2]*.11,d*.2,x+(i%2?s*.25:-s*.25),h*q[1],d*.32,WHITE,{edge:false}); }); }); });
p('seta_calm_picture','풍경 액자','back','large calm landscape picture frame',[1.6,1,.06],function(k,w,h,d){
  k.box(w,h,d*.4,0,h/2,-d*.3,'woodL'); k.box(w*.9,h*.84,d*.3,0,h/2,-d*.02,'#c4e0f0'); k.poly([[-w*.45,0],[w*.45,0],[w*.45,h*.2],[w*.15,h*.48],[-w*.08,h*.2],[-w*.22,h*.34],[-w*.45,h*.14]],d*.2,0,h*.08,d*.2,'#6a9a7a'); k.sphere(h*.09,-w*.24,h*.72,d*.18,'#f0c050',{sz:fz(h*.09,d*.2),seg:10}); });
p('seta_lab_bench','과학 실험대','floor','lab bench with black top sink and tap',[2,1.1,.9],function(k,w,h,d){
  var top=h*.78; k.box(w*.94,top*.9,d*.8,0,top*.45,0,'woodL'); G.each(4,function(i){ k.box(w*.2,top*.68,d*.03,w*(i-1.5)*.23,top*.42,d*.41,'wood'); k.box(w*.05,h*.015,d*.03,w*(i-1.5)*.23,top*.62,d*.44,'metal'); });
  k.box(w,h*.08,d,0,top-h*.04,0,'#2e3238'); k.box(w*.2,h*.012,d*.5,w*.35,top+h*.004,0,'metal');
  k.cyl(w*.012,w*.012,h*.18,w*.35,top+h*.09,-d*.22,'metal',{seg:8}); k.box(w*.025,h*.025,d*.2,w*.35,top+h*.19,-d*.12,'metal'); k.cyl(w*.025,w*.04,h*.1,-w*.38,top+h*.05,d*.15,'dark'); k.cyl(0,w*.014,h*.07,-w*.38,top+h*.135,d*.15,'#5ab4ff',{glow:true}); k.surf(0,top,0,w*.28,d*.4); });
p('seta_periodic_table','주기율표','back','periodic table chart of colored squares',[2.4,1.3,.05],function(k,w,h,d){
  k.box(w,h,d*.5,0,h/2,-d*.2,'paper'); var c=['#e89090','#f0c070','#a8d890','#90b8e0','#c8a8d8'];
  for(var i=0;i<12;i++){ var rows=(i===0||i===11)?5:((i<2||i>7)?4:2); for(var j=0;j<rows;j++) k.box(w*.065,h*.13,d*.3,w*(i-5.5)*.077,h*(.1+j*.155),d*.15,c[(i<2?0:i<8?3:i<10?2:4)]); }
  k.box(w*.35,h*.07,d*.2,0,h*.9,d*.12,'dark'); });
p('seta_specimen_cabinet','표본 진열장','back','glass cabinet with specimen jars',[1.4,2,.4],function(k,w,h,d){
  k.box(w,h,d*.08,0,h/2,-d*.45,'woodD'); [-1,0,1].forEach(function(s){ k.box(w*.045,h,d,s*w*.477,h/2,0,'wood'); }); k.box(w,h*.04,d,0,h*.98,0,'wood'); k.box(w,h*.3,d,0,h*.15,0,'wood');
  [-1,1].forEach(function(s){ k.box(w*.4,h*.22,d*.04,s*w*.24,h*.15,d*.5,'woodL'); });
  [.31,.54,.76].forEach(function(y,j){ k.box(w*.92,h*.018,d*.9,0,h*y,0,'pale'); G.each(5,function(i){ var x=w*(i-2)*.175+(i<2?-w*.02:i>2?w*.02:w*.07), jh=h*(.12+((i+j)%3)*.025); k.cyl(w*.055,w*.055,jh,x,h*y+jh/2+h*.01,0,['#d8d070','#a8d8b0','#c8dce4'][(i+j)%3]); k.cyl(w*.045,w*.045,h*.025,x,h*y+jh+h*.022,0,'dark'); }); }); });
p('seta_music_board','오선 칠판','back','music blackboard with staff lines and notes',[3.4,1.4,.1],function(k,w,h,d){
  k.box(w,h,d*.4,0,h/2,-d*.3,'woodL'); k.box(w*.95,h*.86,d*.2,0,h*.52,-d*.05,'#2e5a46'); k.box(w*.9,h*.05,d,0,h*.05,0,'wood');
  [.72,.36].forEach(function(y){ G.each(5,function(i){ k.box(w*.86,h*.007,d*.08,0,h*(y+(i-2)*.045),d*.1,WHITE,{edge:false}); }); });
  G.each(12,function(i){ var x=w*(-.36+(i%6)*.14+(i>5?.05:0)), y=h*((i>5?.36:.72)+(((i*3)%5)-2)*.0225); k.sphere(w*.015,x,y,d*.18,WHITE,{sx:1.2,sz:fz(w*.015,d*.25),seg:8}); k.box(w*.004,h*.14,d*.06,x+w*.015,y+h*.07,d*.18,WHITE,{edge:false}); }); });
p('seta_grand_piano','그랜드 피아노','floor','black grand piano with open lid and bench',[2.2,1.7,1.5],function(k,w,h,d){
  [[-.36,.2],[.14,.2],[.34,-.3]].forEach(function(q){ k.cyl(w*.028,w*.018,h*.38,w*q[0],h*.19,d*q[1],'#1c1c22'); });
  k.poly([[-w*.46,0],[w*.2,0],[w*.46,h*.06],[w*.46,h*.18],[-w*.46,h*.18]],d*.72,0,h*.36,-d*.08,'#1c1c22');
  k.box(w*.62,h*.04,d*.16,-w*.14,h*.46,d*.35,'#1c1c22'); k.box(w*.56,h*.02,d*.11,-w*.14,h*.49,d*.36,WHITE); G.each(12,function(i){ k.box(w*.016,h*.018,d*.06,-w*.39+i*w*.045,h*.505,d*.34,'dark',{edge:false}); });
  k.box(w*.3,h*.17,d*.03,-w*.14,h*.645,d*.22,'#2a2a32'); k.box(w*.18,h*.12,d*.02,-w*.14,h*.65,d*.25,'paper');
  k.poly([[-w*.4,0],[w*.46,h*.4],[w*.43,h*.43],[-w*.43,h*.03]],d*.6,0,h*.56,-d*.14,'#26262e'); G.bar(k,w*.26,h*.54,w*.2,h*.85,w*.015,-d*.05,'brass');
  k.box(w*.34,h*.07,d*.18,-w*.14,h*.27,d*.41,'#3a2a22'); [-1,1].forEach(function(s){ k.box(w*.025,h*.24,d*.025,-w*.14+s*w*.14,h*.12,d*.41,'dark'); }); });
p('seta_art_wall','학생 그림 전시벽','back','pinned student paintings on wall',[3,1.5,.05],function(k,w,h,d){
  var c=['#e07850','#5a90c8','#6aa860','#e8c050','#9a70b0','#d86888'];
  G.each(8,function(i){ var x=w*(-.37+(i%4)*.247), y=h*(i<4?.74:.26)+(i%2?h*.02:-h*.02); k.box(w*.2,h*.42,d*.35,x,y,-d*.25,'paper',{rz:(k.rand()-.5)*.1}); k.box(w*.14,h*.18,d*.2,x,y-h*.07,d*.05,c[i%6]); k.sphere(w*.032,x+w*.03,y+h*.09,d*.1,c[(i+3)%6],{sz:fz(w*.032,d*.2),seg:8}); }); });
p('seta_plaster_bust','석고상','floor','white plaster bust on pedestal',[.6,1.6,.5],function(k,w,h,d){
  k.box(w*.8,h*.05,d*.85,0,h*.025,0,'woodD'); k.box(w*.56,h*.5,d*.6,0,h*.3,0,'wood'); k.box(w*.72,h*.04,d*.75,0,h*.57,0,'woodD');
  k.poly([[-w*.22,0],[w*.22,0],[w*.46,h*.12],[w*.2,h*.17],[-w*.2,h*.17],[-w*.46,h*.12]],d*.5,0,h*.59,0,'#f2f0ea'); k.cyl(w*.1,w*.14,h*.09,0,h*.79,0,'#f2f0ea',{sz:fz(w*.14,d*.2)}); k.sphere(w*.23,0,h*.89,0,'#f2f0ea',{sy:(h*.1)/(w*.23),sz:fz(w*.23,d*.38)});
  k.sphere(w*.24,0,h*.925,-d*.07,'#dedcd4',{sy:(h*.07)/(w*.24),sz:fz(w*.24,d*.38),seg:8}); k.box(w*.05,h*.045,d*.1,0,h*.875,d*.4,'#e8e6de'); });
p('seta_paint_set','화구 세트','surface','brush jar palette and paint bottles',[.7,.35,.35],function(k,w,h,d){
  k.cyl(w*.09,w*.08,h*.4,-w*.32,h*.2,0,'metal'); ['red',BLUE,'#d8a838','green'].forEach(function(c,i){ G.bar(k,-w*.32+w*(i-1.5)*.025,h*.3,-w*.32+w*(i-1.5)*.08,h*.92,w*.018,(i-1.5)*d*.06,'woodL'); k.sphere(w*.022,-w*.32+w*(i-1.5)*.08,h*.94,(i-1.5)*d*.06,c,{seg:6}); });
  k.cyl(w*.18,w*.18,h*.05,w*.04,h*.025,d*.1,'woodL',{sz:d*.7/(w*.36)}); ['red',BLUE,'#d8a838','green','paper'].forEach(function(c,i){ k.sphere(w*.03,w*.04+Math.cos(i*1.25)*w*.11,h*.06,d*.1+Math.sin(i*1.25)*d*.2,c,{sy:.5,seg:6}); });
  [['red',.3],['#d8a838',.43]].forEach(function(q){ k.cyl(w*.055,w*.055,h*.45,w*q[1],h*.225,-d*.2,q[0]); k.cyl(w*.025,w*.03,h*.12,w*q[1],h*.51,-d*.2,'dark'); }); });
p('seta_pc_row','컴퓨터실 책상 줄','floor','long desk with three computers',[2.6,1.2,.7],function(k,w,h,d){
  var top=h*.62; k.box(w,h*.05,d,0,top-h*.025,0,'pale'); [-.485,0,.485].forEach(function(x){ k.box(w*.025,top-h*.05,d*.85,w*x,(top-h*.05)/2,-d*.03,'metal'); }); k.box(w*.96,top*.4,d*.04,0,top*.6,-d*.38,'metal');
  [-1,0,1].forEach(function(s){ var x=s*w*.32; monitor(k,x,top,-d*.2,w*.23,h*.37,d*.28,s?'#9ad0e8':'#b8e0b0'); k.box(w*.17,h*.018,d*.22,x,top+h*.009,d*.26,'dark'); k.box(w*.04,h*.025,d*.1,x+w*.125,top+h*.012,d*.26,'metal'); k.box(w*.08,h*.3,d*.5,x+w*.09,h*.15,-d*.05,'#55606a'); }); });
p('seta_study_table','열람실 긴 탁자','floor','long library reading table with green lamps',[2.8,1.15,1.1],function(k,w,h,d){
  var top=h*.66; k.box(w,h*.07,d,0,top-h*.035,0,'wood'); G.legs(k,w*.92,top-h*.07,d*.82,w*.035,'woodD'); k.box(w*.82,h*.06,d*.06,0,h*.16,0,'woodD');
  [-1,1].forEach(function(s){ var x=s*w*.24; k.cyl(w*.04,w*.045,h*.025,x,top+h*.012,0,'brass'); k.cyl(w*.008,w*.008,h*.28,x,top+h*.16,0,'brass',{seg:6}); k.box(w*.2,h*.09,d*.2,x,top+h*.295,0,'#2a6a4a');
    k.box(w*.09,h*.014,d*.24,x-s*w*.12,top+h*.01,d*.26,'paper',{ry:s*.2}); }); k.surf(0,top,d*.1,w*.1,d*.35); });
p('seta_book_cart','책 수레','floor','library book return cart with wheels',[1,1.05,.5],function(k,w,h,d){
  [-1,1].forEach(function(s){ k.box(w*.05,h*.85,d*.85,s*w*.47,h*.535,0,'wood'); [-1,1].forEach(function(t){ k.cyl(h*.06,h*.06,d*.1,s*w*.4,h*.06,t*d*.34,'dark',{rx:PI/2}); }); });
  [.17,.57].forEach(function(y){ k.box(w*.94,h*.05,d*.85,0,h*y,0,'woodL'); G.row(k,-w*.43,w*.43,h*(y+.025),h*.36,d*.8,'books'); }); k.box(w*.94,h*.05,d*.08,0,h*.975,-d*.35,'metal'); });
p('seta_broadcast_desk','방송 믹서 책상','floor','broadcast desk with audio mixer microphone monitor',[2.6,1.4,1],function(k,w,h,d){
  var top=h*.55; k.box(w,h*.05,d,0,top-h*.025,0,'woodD'); [-1,1].forEach(function(s){ k.box(w*.05,top-h*.05,d*.85,s*w*.46,(top-h*.05)/2,0,'dark'); }); k.box(w*.88,top*.6,d*.05,0,top*.55,d*.1,'#3a424c');
  k.box(w*.46,h*.08,d*.55,0,top+h*.05,d*.12,'#55606a',{rx:.14});
  G.each(10,function(i,t){ var x=t*w*.42; k.box(w*.006,h*.008,d*.24,x,top+h*.095,d*.21,'dark',{rx:.14,edge:false}); k.box(w*.025,h*.03,d*.04,x,top+h*.105,d*(.15+k.rand()*.18),i%4?'paper':'red'); k.cyl(w*.011,w*.011,h*.035,x,top+h*.12,-d*.05,['#f0d060','paper','#5ad0ff'][i%3],{seg:6}); });
  [-1,1].forEach(function(s){ monitor(k,s*w*.35,top,-d*.28,w*.24,h*.37,d*.24,s<0?'#9ad0e8':'#b8e0b0'); });
  k.cyl(w*.045,w*.05,h*.02,-w*.31,top+h*.01,d*.28,'dark',{sz:fz(w*.05,d*.12)}); bar(k,-w*.31,top,-w*.35,top+h*.26,h*.022,d*.03,d*.28,'metal'); bar(k,-w*.35,top+h*.26,-w*.25,top+h*.33,h*.022,d*.03,d*.28,'metal'); k.box(w*.07,h*.07,d*.1,-w*.23,top+h*.34,d*.28,'dark',{rz:.35});
  k.torus(w*.045,w*.012,w*.33,top+h*.075,d*.22,'dark',{arc:PI,sz:fz(w*.012,d*.03)}); [-1,1].forEach(function(s){ k.sphere(w*.022,w*.33+s*w*.045,top+h*.05,d*.22,'red',{seg:8,sz:fz(w*.022,d*.06)}); });
  k.box(w*.1,h*.12,d*.2,0,h*.94,-d*.35,'dark'); k.box(w*.015,h*.36,d*.04,0,h*.72,-d*.38,'metal'); k.surf(w*.2,top,d*.3,w*.08,d*.15); });
p('seta_onair_sign','방송 중 표시등','back','red glowing on air light box',[1,.36,.12],function(k,w,h,d){
  k.box(w,h,d*.6,0,h/2,-d*.2,'dark'); k.box(w*.9,h*.74,d*.25,0,h/2,d*.2,'#ff4a3a',{glow:true});
  [-.3,-.16,.02,.17,.31].forEach(function(x,i){ if(i===0){ k.torus(h*.16,h*.045,w*x,h/2,d*.37,WHITE,{seg:14,sz:fz(h*.045,d*.12)}); } else { k.box(w*.025,h*.42,d*.06,w*x-w*.035,h/2,d*.37,WHITE); k.box(w*.025,h*.42,d*.06,w*x+w*.025,h/2,d*.37,WHITE); k.box(w*.07,h*.07,d*.05,w*x-w*.005,h*(i%2?.68:.5),d*.38,WHITE); } }); });
p('seta_studio_window','녹음 부스 유리창','back','studio window into recording booth',[3,1.5,.14],function(k,w,h,d){
  k.box(w,h,d*.3,0,h/2,-d*.35,'metal'); k.box(w*.93,h*.86,d*.2,0,h/2,-d*.1,'#3c5260');
  [-.22,.22].forEach(function(x){ bar(k,w*x,h*.12,w*x,h*.55,w*.01,d*.2,d*.1,'metal'); k.sphere(w*.035,w*x,h*.6,d*.14,'dark',{sz:fz(w*.035,d*.3),seg:10}); k.torus(w*.05,w*.006,w*x,h*.6,d*.18,'metal',{sz:fz(w*.006,d*.1)}); });
  G.each(2,function(i){ bar(k,w*(-.4+i*.55),h*.45,w*(-.28+i*.55),h*.85,w*.012,d*.2,d*.1,'#a4c8d4'); });
  k.box(w*.025,h*.9,d*.5,0,h/2,d*.15,'metal'); [.05,.95].forEach(function(y){ k.box(w,h*.08,d*.7,0,h*y,d*.12,'dark'); }); });
p('seta_acoustic_panel','흡음 벽판','back','sound absorbing foam wall panels',[2,2,.12],function(k,w,h,d){
  k.box(w,h,d*.3,0,h/2,-d*.35,'#454c56'); for(var i=0;i<4;i++) for(var j=0;j<4;j++) k.box(w*.22,h*.22,d*((i+j)%2?.6:.35),w*(i-1.5)*.245,h*(j+.5)/4,d*((i+j)%2?.1:-.02),(i+j)%2?'#6a7684':'#586270'); });
p('seta_audio_rack','음향 장비 랙','floor','rack of audio equipment with dials',[.8,1.5,.6],function(k,w,h,d){
  k.box(w,h*.96,d*.9,0,h*.52,-d*.05,'dark'); [-1,1].forEach(function(s){ k.box(w*.15,h*.04,d*.8,s*w*.38,h*.02,0,'metal'); });
  G.each(6,function(i){ var y=h*(.13+i*.152); k.box(w*.86,h*.12,d*.04,0,y,d*.42,i%2?'#6a747e':'metal'); G.each(4,function(j){ if(i%2) k.cyl(w*.035,w*.035,d*.07,w*(j*.18-.27),y,d*.46,'dark',{rx:PI/2,seg:8}); else k.box(w*.1,h*.025,d*.03,w*(j*.19-.28),y,d*.46,['#5aff8a','#5ad0ff','#ffb43a','#5aff8a'][j],{glow:true}); }); }); });
p('seta_council_banner','학생회 현수막','back','long banner with star emblem',[3,.65,.05],function(k,w,h,d){
  k.box(w,h*.9,d*.4,0,h*.45,-d*.3,BLUE); [-1,1].forEach(function(s){ k.cyl(h*.07,h*.07,d,s*w*.47,h*.9,0,'brass',{rx:PI/2}); });
  k.cyl(h*.3,h*.3,d*.2,-w*.37,h*.45,0,'paper',{rx:PI/2,seg:20}); var st=[]; for(var i=0;i<10;i++){ var a=PI/2+i*PI/5, r=h*(i%2?.1:.24); st.push([Math.cos(a)*r,Math.sin(a)*r]); } k.poly(st,d*.15,-w*.37,h*.45,d*.2,'#e0a42a');
  G.each(6,function(j){ k.box(w*.065,h*.36,d*.2,w*(-.19+j*.112),h*.47,d*.05,'paper'); k.box(w*.035,h*.07,d*.15,w*(-.19+j*.112),h*(j%2?.54:.42),d*.22,BLUE); }); });
p('seta_club_posters','동아리 포스터 벽','back','overlapping club posters and photos',[2.4,1.4,.05],function(k,w,h,d){
  var c=['#e07850','#3a5a8a','#e8c050','paper','#6aa860','#d86888','dark'];
  [[-.36,.68,.24,.55],[-.12,.4,.18,.6],[.1,.74,.2,.4],[.34,.55,.26,.7],[-.37,.2,.2,.3],[.1,.24,.18,.34],[.38,.1,.14,.18]].forEach(function(q,i){ var x=w*q[0], y=h*q[1]; k.box(w*q[2],h*q[3],d*.3,x,y,-d*.3+i*d*.05,c[i],{rz:(k.rand()-.5)*.2}); k.box(w*q[2]*.6,h*q[3]*.12,d*.1,x,y+h*q[3]*.22,d*.25,c[(i+3)%7]); k.sphere(w*q[2]*.2,x,y-h*q[3]*.12,d*.2,c[(i+2)%7],{sz:fz(w*q[2]*.2,d*.15),seg:8}); }); });

// ───── 체육관·창고·급식실
p('seta_court_lines','농구 코트 선','floor','basketball floor lines with key and arc',[5.6,.05,7],function(k,w,h,d){
  var t=w*.012, zb=-d*.47; line(k,w,t,0,zb,h); line(k,w,t,0,d*.48,h); [-1,1].forEach(function(s){ line(k,t,d*.96,s*(w/2-t/2),0,h); });
  k.box(w*.32,h*.3,d*.4,0,h*.15,zb+d*.2,'#b4603c',{edge:false}); [-1,1].forEach(function(s){ line(k,t,d*.4,s*w*.16,zb+d*.2,h); }); line(k,w*.32,t,0,zb+d*.4,h);
  ring(k,w*.14,t*.5,0,zb+d*.4,h); ring(k,w*.4,t*.5,0,zb+d*.14,h,WHITE,{arc:PI,sy:Math.min(1.6,d*.46/(w*.4))}); [-1,1].forEach(function(s){ line(k,t,d*.14,s*w*.4,zb+d*.07,h); }); ring(k,w*.16,t*.5,0,d*.48,h,WHITE,{arc:PI,rz:PI,sy:.9}); });
p('seta_court_ground','야외 농구 코트 바닥','floor','blue painted outdoor basketball court',[7,.05,8],function(k,w,h,d){
  var t=w*.012, zb=-d*.45; k.box(w,h*.2,d,0,h*.1,0,'#5a86a8',{edge:false}); k.box(w*.3,h*.15,d*.4,0,h*.26,zb+d*.2,'#c0684a',{edge:false});
  line(k,w*.94,t,0,zb,h); line(k,w*.94,t,0,d*.46,h); [-1,1].forEach(function(s){ line(k,t,d*.91,s*w*.47,0,h); line(k,t,d*.4,s*w*.15,zb+d*.2,h); line(k,t,d*.12,s*w*.37,zb+d*.06,h); }); line(k,w*.3,t,0,zb+d*.4,h);
  ring(k,w*.13,t*.5,0,zb+d*.4,h); ring(k,w*.37,t*.5,0,zb+d*.12,h,WHITE,{arc:PI,sy:Math.min(1.6,d*.46/(w*.37))}); });
p('seta_gym_stage','강당 무대','back','school auditorium stage with red curtains',[6.4,3.8,1],function(k,w,h,d){
  k.box(w,h*.24,d,0,h*.12,0,'woodD'); G.each(8,function(i,t){ k.box(w*.1,h*.17,d*.03,t*w*.94,h*.12,d*.5,'wood'); });
  k.box(w*.7,h*.6,d*.1,0,h*.54,-d*.45,'#3a2a34');
  [-1,1].forEach(function(s){ k.box(w*.07,h*.72,d*.7,s*w*.465,h*.6,-d*.1,'woodL'); G.each(4,function(i){ k.cyl(w*.025,w*.034,h*.6,s*w*(.41-i*.045),h*.54,-d*.2+(i%2)*d*.08,i%2?'#8a2a24':'red',{seg:8,sz:fz(w*.034,d*.2)}); }); });
  k.box(w,h*.08,d*.8,0,h*.96,-d*.05,'woodL'); G.each(10,function(i,t){ k.cyl(w*.045,w*.045,h*.1,t*w*.78,h*.87,-d*.1,i%2?'#8a2a24':'red',{seg:8,sz:fz(w*.045,d*.25)}); });
  k.box(w*.09,h*.17,d*.3,0,h*.325,d*.1,'wood'); k.box(w*.11,h*.025,d*.35,0,h*.42,d*.1,'woodL'); });
p('seta_gym_window','체육관 높은 창','back','high gym windows with protective grille',[3,1.3,.12],function(k,w,h,d){
  k.box(w*.96,h*.9,d*.2,0,h/2,-d*.35,'#c0e0f0',{glow:true}); G.each(4,function(i){ k.box(w*.025,h,d*.5,w*(i/3-.5)*.975,h/2,-d*.1,'metal'); }); [.03,.5,.97].forEach(function(y){ k.box(w,h*.06,d*.6,0,h*y,-d*.05,'metal'); });
  G.each(12,function(i,t){ k.box(w*.006,h*.94,d*.1,t*w*.96,h/2,d*.35,'#55606a',{edge:false}); }); });
p('seta_equipment_rack','체육용품 선반','back','metal shelf full of balls and gear',[1.8,2,.55],function(k,w,h,d){
  [-1,1].forEach(function(s){ [-1,1].forEach(function(t){ k.box(w*.035,h,d*.08,s*w*.482,h/2,t*d*.45,'metal'); }); });
  [.07,.38,.68,.97].forEach(function(y){ k.box(w,h*.025,d,0,h*y,0,'#7a828a'); });
  G.each(5,function(i){ var r=Math.min(w*.08,h*.11,d*.4); k.sphere(r,w*(i-2)*.185,h*.395+r,0,['#d8702a','paper','#d8702a','#3a6ea5','#e8d050'][i],{edge:false,seg:12}); });
  G.each(3,function(i){ k.box(w*.26,h*.18,d*.8,w*(i-1)*.3,h*.175,0,['#3a6ea5','red','green'][i]); k.box(w*.1,h*.03,d*.03,w*(i-1)*.3,h*.2,d*.42,'paper'); });
  G.each(4,function(i){ var x=w*(-.38+i*.13); k.cyl(0,w*.05,h*.2,x,h*.79,d*.05,'#e8702a',{seg:8}); }); G.bar(k,w*.14,h*.72,w*.42,h*.9,w*.035,d*.2,'woodL'); G.bar(k,w*.42,h*.72,w*.16,h*.88,w*.035,0,'woodD'); });
p('seta_hurdles','허들 더미','floor','stacked track hurdles',[1.3,1,.7],function(k,w,h,d){
  G.each(3,function(i){ var z=d*(.35-i*.35), x=w*(i-1)*.06; [-1,1].forEach(function(s){ k.box(w*.045,h*.94,d*.05,x+s*w*.39,h*.47,z,'metal'); k.box(w*.05,h*.05,d*.28,x+s*w*.39,h*.025,z,'dark'); });
    k.box(w*.84,h*.14,d*.06,x,h*.92,z,'paper'); [-.24,0,.24].forEach(function(q){ k.box(w*.1,h*.142,d*.065,x+w*q,h*.92,z,'dark'); }); }); });
p('seta_serving_counter','급식 배식대','floor','lunch serving counter with food pans and sneeze guard',[4,1.55,.9],function(k,w,h,d){
  var top=h*.56; k.box(w,top*.88,d*.8,0,top*.44,-d*.05,'#c4ccd0'); k.box(w,h*.05,d,0,top-h*.025,0,'metal'); G.each(4,function(i,t){ k.box(w*.21,top*.55,d*.03,t*w,top*.45,d*.36,'#aab4ba'); });
  [.1,.2].forEach(function(o){ k.box(w,h*.015,d*.03,0,top-h*o,d*.48,'metal'); });
  G.each(5,function(i,t){ var x=t*w*.92; k.box(w*.15,h*.05,d*.42,x,top+h*.025,-d*.06,'#8a949a'); k.sphere(w*.058,x,top+h*.045,-d*.06,['paper','#c85030','#7aa040','#d89838','#9a6030'][i],{sy:(h*.05)/(w*.058),sz:Math.min(1,d*.18/(w*.058)),seg:8}); });
  [-.49,-.17,.17,.49].forEach(function(x){ k.box(w*.012,h*.35,d*.03,w*x,top+h*.17,d*.2,'metal'); }); k.box(w,h*.2,d*.02,0,top+h*.25,d*.22,'#c8e4ec',{rx:-.45,sy:.18});
  k.box(w,h*.025,d*.4,0,top+h*.35,d*.05,'metal'); k.box(w*.97,h*.06,d*.06,0,h*.97,-d*.25,'metal'); [-1,1].forEach(function(s){ k.box(w*.012,h*.04,d*.06,s*w*.45,h*.93,-d*.25,'metal'); k.box(w*.012,h*.4,d*.05,s*w*.45,h*.74,-d*.25,'metal'); }); k.surf(0,top+h*.37,d*.05,w*.45,d*.2); });
p('seta_lunch_table','급식 긴 식탁','floor','long cafeteria table with round stools and trays',[2.6,.78,1.5],function(k,w,h,d){
  var top=h*.94; k.box(w,h*.08,d*.52,0,top,0,'#d8dcc8'); [-1,1].forEach(function(s){ k.box(w*.04,top,d*.06,s*w*.4,top/2,0,'metal'); k.box(w*.05,h*.05,d*.82,s*w*.4,h*.12,0,'metal'); });
  [-1,1].forEach(function(t){ [-1,0,1].forEach(function(i){ var x=i*w*.27; k.cyl(w*.065,w*.065,h*.09,x,h*.57,t*d*.39,'#3a7ab0',{sz:Math.min(1,d*.1/(w*.065))}); k.cyl(w*.014,w*.014,h*.53,x,h*.265,t*d*.39,'metal',{seg:6});
    k.box(w*.2,h*.018,d*.17,x,top+h*.049,t*d*.14,'metal'); }); }); k.surf(0,h*.99,0,w*.45,d*.2); });
p('seta_tray_station','식판 반납대','floor','cart stacked with metal lunch trays and cutlery bins',[1.3,1.2,.7],function(k,w,h,d){
  [-1,1].forEach(function(s){ [-1,1].forEach(function(t){ k.box(w*.035,h*.62,d*.06,s*w*.46,h*.37,t*d*.42,'metal'); k.sphere(h*.035,s*w*.46,h*.035,t*d*.42,'dark',{seg:8}); }); });
  k.box(w,h*.05,d,0,h*.66,0,'#c4ccd0'); k.box(w*.96,h*.03,d*.92,0,h*.24,0,'#8a949a');
  [-1,1].forEach(function(s){ G.each(5,function(i){ k.box(w*.38,h*.028,d*.65,s*w*.23,h*(.7+i*.042),0,i%2?'metal':'#d4dce0'); }); k.box(w*.3,h*.2,d*.55,s*w*.23,h*.355,0,'#4a6a8a'); });
  k.cyl(w*.07,w*.06,h*.18,0,h*.775,d*.25,'dark',{sz:fz(w*.07,d*.2)}); [-1,0,1].forEach(function(i){ bar(k,i*w*.02,h*.82,i*w*.06,h*.99,w*.015,d*.04,d*.25,'metal'); }); });

var SB=window.bgScenes; if(!SB) return;
var D=SB.dsl, F=D.F, B=D.B, L=D.L, R=D.R, A=D.A, ON=D.ON, GR=D.GR, X=D.X, room=D.room, out=D.out;
var CAT='현대 학원물';
function S(no,n,k,rm,put,cam){ SB.add({cat:CAT, no:no, id:'s'+('00'+no).slice(-3), n:n, k:k, room:rm, put:put, cam:cam}); }
function lights(y,d){ return [A('arc_ceiling_light',-1.6,y,d),A('arc_ceiling_light',1.6,y,d)]; }

S(1,'학교 전경',['학교 전경','학교 외관','학교 건물','교사 전경'],out('dirt','day','city'),[
  F('seta_school_building',0,30),F('seta_school_wing',-15.5,31),F('seta_school_wing',15.5,31),F('seta_flag_poles',-9,24),F('seta_assembly_stand',7,24),F('seta_track_lanes',0,18),F('sch_goal_post',-9,16),F('seta_school_gate',0,11.5),F('st_stone_wall',-7,11.6),F('st_stone_wall',7,11.6),F('nat_cherry',-13,22),F('nat_cherry',13,21),F('nat_round_tree',-22,29),F('nat_round_tree',22,29)],{eye:6,horizon:330,fov:75});
S(2,'학교 정문',['학교 정문','교문','정문 앞','등굣길','하굣길'],out('stone','day','city'),[
  F('seta_school_gate',0,9),F('seta_school_building',0,34),F('seta_guard_booth',-5.8,10.5),F('st_stone_wall',7,12),F('st_stone_wall',-8,13),F('nat_cherry',-6.5,14),F('nat_cherry',6.5,13),F('nat_cherry',-8,23),F('nat_cherry',8,23),F('st_streetlight',4.8,7),F('veh_bicycle',4,5.6),F('nat_flower_bed',-4,6.8)]);
S(3,'본관 입구',['본관 입구','본관','학교 현관','중앙 현관'],out('stone','day','none'),[
  F('seta_entrance_porch',0,11),F('seta_school_wing',-8.6,19),F('seta_school_wing',8.6,19),F('seta_flag_poles',-6,10),F('nat_flower_bed',-3.6,8),F('nat_flower_bed',3.6,8),F('nat_round_tree',7,10),F('nat_pine',-8,9),F('st_bench',4,6),F('st_trash_cans',-4.2,6.4)]);
S(4,'일반 교실',['일반 교실','교실','수업 시간'],room(9,4.6,3.3),[
  B('sch_blackboard',0,.8),B('home_wall_clock',0,2.45),B('sch_bulletin',3.2,1.1),F('sch_podium',-1.5,7.8),GR('sch_student_desk',[-2.4,-.9,.9,2.4],[4.2,5.6,7]),GR('sch_student_chair',[-2.4,-.9,.9,2.4],[3.75,5.15,6.55]),L('seta_class_window',7.2,.9),R('arc_sliding_door',7.6,0)].concat(lights(3.05,6)));
S(5,'교실 뒷자리',['교실 뒷자리','뒷자리','맨 뒷자리','교실 뒤'],room(7.5,4,3.2),[
  B('seta_cubby_lockers',-.6,0),B('seta_class_poster',-.8,1.35),B('home_wall_clock',1.5,2.4),F('seta_cleaning_corner',3.2,6.8),L('seta_class_window',6.9,.9),R('arc_sliding_door',6.4,0),F('sch_student_desk',-2.1,3.7),ON('prop_backpack'),F('sch_student_chair',-2.1,4.3),F('sch_student_desk',-.2,4.9),ON('prop_books_stack'),F('sch_student_chair',-.2,5.5),F('sch_student_desk',1.9,3.9),F('sch_student_chair',1.9,4.5),F('sch_student_desk',-2.4,5.5),F('sch_student_desk',2.3,5.6),F('prop_backpack',2.6,3.7)].concat(lights(3,5)));
S(6,'학교 복도',['학교 복도','복도','쉬는 시간'],room(16,2.4,3.1),[
  F('seta_hall_floor',0,4),L('seta_class_window',5.2,.95),L('seta_class_window',9,.95),L('seta_class_window',12.8,.95),R('arc_sliding_door',4.6,0),R('sch_lockers',7.3,0),R('arc_sliding_door',10,0),R('sch_bulletin',12.6,1),A('seta_room_plate',1.7,2.35,6.5),A('seta_room_plate',1.7,2.35,11),A('arc_ceiling_light',0,2.95,5),A('arc_ceiling_light',0,2.95,9),A('arc_ceiling_light',0,2.95,13),B('arc_double_door',0,0),F('prop_extinguisher',1.9,8.6)]);
S(7,'학교 계단',['학교 계단','계단','층계참','계단참'],room(9,3.6,3.8),[
  F('seta_stairs_up',-1.7,5),B('seta_stairs_side',1.8,0),B('seta_gym_window',-.2,2.5),L('seta_floor_sign',7.4,1.4),R('sch_bulletin',6.4,1.1),F('prop_extinguisher',2.7,4.6),F('home_plant_pot',3,6.4),A('arc_ceiling_light',.6,3.55,5.6)]);
S(8,'학교 옥상',['학교 옥상','옥상'],out('stone','day','city'),[
  GR('seta_chain_fence',[-7.5,-4.5,-1.5,1.5,4.5,7.5],[13]),F('seta_roof_house',-4.6,8.6),F('seta_water_tank',5.2,9.4),F('st_bench',-1.8,9.6),F('st_aircon_unit',3.4,7),F('st_aircon_unit',4.5,7),F('arc_chimney',6.4,11),F('sci_antenna',2.6,11.4),A('poly_cloud',-6,7,28),A('poly_cloud',8,9,34)]);
S(9,'교무실',['교무실','선생님 자리'],room(10,5.2,3.2),[
  B('seta_schedule_board',0,1),B('off_binders',-3.4,0),B('off_file_cabinet',3,0),B('home_wall_clock',0,2.6),F('seta_teacher_desk',-2.6,4.6),F('off_office_chair',-1.5,4.2),F('seta_teacher_desk',2.6,4.8),F('off_office_chair',1.5,4.4),F('seta_teacher_desk',-2.8,7),F('seta_teacher_desk',-1,7),F('seta_teacher_desk',2.4,7.2),F('off_copier',4.4,8.6),F('kit_water_dispenser',-4.6,8.8),L('seta_class_window',8.2,.95),R('arc_sliding_door',8.4,0)].concat(lights(3,5.6)));
S(10,'교장실',['교장실','교장 선생님','이사장실'],room(8,4.4,3.4),[
  B('seta_portrait_row',0,2.25),B('sch_trophy_case',-2.9,0),B('home_bookcase',2.8,0),F('seta_exec_chair',0,6.9),F('seta_exec_desk',0,5.9),F('seta_flag_stand',-1.6,6.9),F('home_plant_pot',1.7,6.9),F('home_armchair',-2.2,4.2),F('home_armchair',2.2,4.2),F('home_coffee_table',0,3.7),ON('east_tea_set'),L('home_curtain',6.8,.3),A('arc_ceiling_light',0,3.2,5)]);
S(11,'보건실',['보건실','양호실','보건 선생님'],room(8,4.4,3),[
  F('off_hospital_bed',-2.6,5.4),F('off_curtain_screen',-.9,6.3),F('off_hospital_bed',-2.6,7.2),F('seta_height_scale',.6,7.4),B('seta_eye_chart',1.6,.9),B('off_med_cabinet',3,0),F('off_desk_pc',2.4,5.2),F('off_office_chair',1.5,4.6),F('sch_student_chair',.9,5.4),B('home_blinds',-1.8,1.1),B('home_wall_clock',.2,2.35),F('prop_first_aid',-.4,4.2)].concat(lights(2.85,5)));
S(12,'상담실',['상담실','상담 선생님','진로 상담'],room(6.6,3.4,2.8),[
  B('seta_calm_picture',0,1.2),B('home_bookcase',-2.4,0),B('home_blinds',2.2,1),F('home_armchair',-1.5,4.6),F('home_armchair',1.5,4.6),F('home_coffee_table',0,4.3),ON('east_tea_set'),F('home_plant_pot',2.6,5.8),F('home_floor_lamp',-1.2,5.9),L('seta_class_poster',5.6,1),R('arc_sliding_door',5.4,0),A('arc_ceiling_light',0,2.65,4.4)]);
S(13,'과학실',['과학실','실험실습','과학 시간'],room(9,4.8,3.3),[
  B('sch_blackboard',-.4,.85),B('seta_specimen_cabinet',-3.7,0),B('seta_periodic_table',3.1,1.2),F('seta_lab_bench',-2.2,4.4),ON('sch_flasks',-.2),F('seta_lab_bench',2.2,4.4),ON('sch_microscope',-.2),F('seta_lab_bench',-1.7,6.7),ON('sch_flasks'),F('seta_lab_bench',1.7,6.7),ON('sch_microscope'),F('sch_skeleton',3.9,7.8),F('kit_bar_stool',-1,4),F('kit_bar_stool',1,4),L('seta_class_window',7.6,.95)].concat(lights(3.05,6)));
S(14,'음악실',['음악실','음악 시간','피아노'],room(9,4.8,3.3),[
  B('seta_music_board',.2,.8),B('seta_portrait_row',.2,2.35),B('seta_acoustic_panel',-3.6,.5),B('seta_acoustic_panel',3.7,.5),F('seta_grand_piano',-2.4,6),F('sch_music_stand',.2,6.4),F('sch_music_stand',1.2,6),F('lei_drum_set',3,7.4),F('prop_guitar',2,4.8),GR('sch_student_chair',[-1.4,0,1.4],[4]),L('home_curtain',7.6,.4),R('seta_class_window',7.4,.95)].concat(lights(3.1,5.6)));
S(15,'미술실',['미술실','미술 시간','화실 수업','미술부'],room(9,4.8,3.3),[
  B('seta_art_wall',0,1.2),B('kit_pantry',-3.5,0),B('home_drawers',3.4,0),F('prop_easel',-2.4,4.6),F('prop_easel',2.5,4.8),F('prop_easel',-1.6,6.8),F('seta_plaster_bust',.1,6.6),F('seta_plaster_bust',2.2,7.6),F('table',-3,3.8),ON('seta_paint_set'),F('table',3,3.8),ON('seta_paint_set'),F('sch_student_chair',-1.2,4.3),F('sch_student_chair',1.3,4.5),L('seta_class_window',7.2,.95)].concat(lights(3.05,5.6)));
S(16,'컴퓨터실',['컴퓨터실','전산 시간','정보실'],room(10,4.8,3.2),[
  B('off_screen',0,1.1),B('home_wall_aircon',3.4,2.4),F('sch_podium',-.2,9),GR('seta_pc_row',[-2.5,2.5],[4.4,6.2,8]),GR('off_office_chair',[-2.5,2.5],[3.75,5.55,7.35]),L('home_blinds',7.4,1),L('home_blinds',9,1),R('arc_sliding_door',8.4,0)].concat(lights(3,5.6)));
S(17,'도서관',['도서관','서가','도서실'],room(10,5,3.4),[
  B('sch_library_shelf',-3.4,0),B('sch_library_shelf',-1,0),B('seta_class_window',2.5,.9),F('sch_library_shelf',-3.7,6.8),F('sch_library_shelf',3.9,8),F('seta_study_table',-1.9,4.8),ON('prop_books_stack'),F('sch_student_chair',-2.4,4.2),F('sch_student_chair',-1.2,4.2),F('seta_study_table',1.9,5.8),F('sch_student_chair',1.4,5.2),F('sch_student_chair',2.6,5.2),F('seta_book_cart',3,4.2),F('off_reception',2.8,9),F('sch_globe',-4,4.6),L('sch_library_shelf',8.6,0)].concat(lights(3.15,6)));
S(18,'방송실',['방송실','교내 방송','방송부'],room(7,3.8,3),[
  B('seta_studio_window',0,1.15),B('seta_onair_sign',0,2.62),B('seta_acoustic_panel',-2.7,.4),B('seta_acoustic_panel',2.7,.4),F('seta_broadcast_desk',0,4.8),F('off_office_chair',-1.55,4.2),F('off_office_chair',1.6,5.4),F('seta_audio_rack',2.7,5.4),F('lei_speaker',-3,6),F('lei_mic_stand',-2.2,4.6),R('seta_schedule_board',5.9,1),A('arc_ceiling_light',0,2.85,4.4)]);
S(19,'학생회실',['학생회실','학생회','학생회장'],room(8.6,4.4,3.1),[
  B('seta_council_banner',0,2.25),B('off_whiteboard_notes',0,1.05),B('off_binders',-3,0),B('sch_trophy_case',3,0),F('seta_exec_desk',0,7.3),F('off_meeting_table',0,5),ON('off_laptop',-.5),ON('off_paper_stack',.6),F('off_office_chair',-2.1,4.4),F('off_office_chair',2.1,4.4),F('off_office_chair',-2.1,5.6),F('off_office_chair',2.1,5.6),F('home_plant_pot',-3.6,6.6),L('seta_class_window',7,.95),R('off_file_cabinet',6.8,0)].concat(lights(2.95,5.4)));
S(20,'동아리실',['동아리실','동아리방','동아리','부실'],room(7.6,3.8,2.9),[
  B('seta_club_posters',-.4,1.15),B('home_bookcase',-2.8,0),B('home_drawers',-.4,0),B('home_fridge',2.9,0),F('home_sofa_l',-2.2,5.6),F('home_kotatsu',0,4.4),ON('kit_fruit_basket'),F('home_cushion',-.9,3.8),F('table',2.1,5),ON('off_laptop'),F('sch_student_chair',1.5,4.3),F('sch_student_chair',2.6,5.9),F('prop_guitar',1.4,6.6),F('prop_boxes_moving',3,6.6),R('sch_whiteboard',6.2,0),L('home_blinds',6.2,1),A('arc_ceiling_light',0,2.75,4.6)]);
S(21,'체육관',['체육관','강당','체육 시간'],room(14,7.5,6.2),[
  B('seta_gym_stage',0,0),B('seta_gym_window',-5.2,3.4),B('seta_gym_window',5.2,3.4),F('seta_court_lines',0,5),F('sch_basket_hoop',-5,10.5),F('sch_basket_hoop',5,10.5),F('sch_balls',-3.6,6),F('sch_vault',4.2,7),F('sch_mats',5,9),F('prop_ball',.9,4.6),L('seta_gym_window',12,3),R('seta_gym_window',12,3),A('arc_ceiling_light',-3,5.6,9),A('arc_ceiling_light',3,5.6,9)]);
S(22,'운동장',['운동장','체육대회','조회대'],out('dirt','day','city'),[
  F('seta_school_building',0,38),F('seta_school_wing',-17,38),F('seta_assembly_stand',-8,18),F('seta_flag_poles',-4,22),F('seta_track_lanes',0,12.5),F('sch_goal_post',5,18),F('sch_water_taps',6,9),F('prop_ball',1,5),F('st_bench',-4.4,7.4),F('nat_round_tree',-14,22),F('nat_round_tree',13,24),F('nat_cherry',17,30),F('seta_chain_fence',9,13)]);
S(23,'농구장',['농구장','농구 코트','농구'],out('stone','sunset','city'),[
  F('seta_court_ground',0,4.4),F('sch_basket_hoop',0,11.6),GR('seta_chain_fence',[-7.5,-4.5,-1.5,1.5,4.5,7.5],[15.5]),F('st_bench',-5.4,9),F('st_bench',5.4,8),F('lei_scoreboard',5.6,12),F('st_streetlight',-6.4,12.5),F('prop_ball',1.4,5),F('prop_backpack',-4,6),F('kit_water_dispenser',4.8,6.6),F('nat_round_tree',-9,19),F('seta_school_wing',10,26)]);
S(24,'체육용품 창고',['체육용품 창고','체육 창고','체육창고','뜀틀 창고'],room(6.6,3.4,2.8),[
  B('seta_equipment_rack',-2.1,0),B('seta_equipment_rack',-.2,0),B('seta_gym_window',1.9,1.75),F('sch_mats',2,6),F('sch_vault',-2.4,5),F('sch_balls',1.9,4.6),F('seta_hurdles',.7,5.7),F('st_cones',-1.2,4.2),F('sch_mats',-2.2,3.6),F('prop_baseball_set',3,5.2),F('prop_ball',.6,3.7),L('arc_ladder',5.4,0),R('arc_sliding_door',5.4,0),A('arc_ceiling_light',0,2.65,4.4)]);
S(25,'급식실',['급식실','급식','구내식당','점심시간'],room(11,5.6,3.4),[
  B('shop_menu_board',-2.4,2),B('arc_tile_wall',-3.6,0),B('arc_tile_wall',-1.2,0),B('home_wall_clock',.6,2.5),F('seta_serving_counter',-2.2,9.4),F('seta_tray_station',1,9.4),F('kit_water_dispenser',4.8,9),F('seta_lunch_table',-2.6,4.6),F('seta_lunch_table',2.6,4.6),F('seta_lunch_table',-2.6,6.8),F('seta_lunch_table',2.6,6.8),ON('kit_food_tray'),R('seta_class_window',9.4,1),L('seta_class_window',9.4,1)].concat(lights(3.2,5),lights(3.2,8)));
})();
