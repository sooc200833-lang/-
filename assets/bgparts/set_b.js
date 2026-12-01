/* 현대 학원물 장면 26~50 과 그 장면에 쓰는 부품. scenes.js 뒤에 불러온다. */
(function(){
"use strict";
var G=window.BGH, PI=G.PI, n=G.n, E=G.each, p=G.pack('장면 소품');
var NE={edge:false};
var BOOK=['#b04a3a','#3a5a8a','#e0b040','#4a7a52','#e8e0d0','#7a5a8a'];

// ───── 도우미
function pick(a,i){ return a[((i%a.length)+a.length)%a.length]; }
// 바닥재: 판 + 줄눈
function tiles(k,w,h,d,base,line,nx,nz){ k.box(w,h*.7,d,0,h*.35,0,base,NE);
  for(var i=0;i<=nx;i++) k.box(w*.005,h*.3,d,(w*.995)*(i/nx-.5),h*.85,0,line,NE);
  for(var j=0;j<=nz;j++) k.box(w,h*.2,d*.004,0,h*.8,(d*.996)*(j/nz-.5),line,NE); }
// 작은 네 다리 의자
function seat(k,x,z,w,h,d,c,leg){ k.box(w,h*.1,d,x,h*.5,z,c); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ k.box(w*.09,h*.46,d*.09,x+q[0]*w*.42,h*.23,z+q[1]*d*.42,leg); }); }

// ───── 바닥
p('setb_floor_tile','밝은 타일 바닥','floor','light square tile floor area',[8,.03,7],function(k,w,h,d){ tiles(k,w,h,d,'#d8d8d2','#8a8a86',13,12); });
p('setb_floor_dark','어두운 카펫 바닥','floor','dark patterned carpet floor',[10,.03,8],function(k,w,h,d){ k.box(w,h*.7,d,0,h*.35,0,'#34304a',NE); for(var i=0;i<8;i++) for(var j=0;j<7;j++) k.box(w*.03,h*.3,d*.03,w*((i+.5)/8-.5)+(j%2?w*.03:-w*.03),h*.85,d*((j+.5)/7-.5),pick(['#8a4a8a','#3a7a9a','#b08a3a'],i+j),{edge:false,ry:PI/4}); });
p('setb_floor_vehicle','차량 바닥','floor','vehicle aisle floor with yellow lines',[3.5,.03,7],function(k,w,h,d){ k.box(w,h*.7,d,0,h*.35,0,'#6a6e72',NE); [-1,1].forEach(function(s){ k.box(w*.03,h*.3,d,s*w*.22,h*.85,0,'#d8b030',NE); }); for(var j=0;j<8;j++) k.box(w*.4,h*.2,d*.006,0,h*.8,d*((j+.5)/8-.5),'#4a4e52',NE); });
p('setb_pave_path','보도블록 길','floor','paved block walkway',[3,.03,10],function(k,w,h,d){ tiles(k,w,h,d,'#c4b49c','#8a7a66',5,16); [-1,1].forEach(function(s){ k.box(w*.05,h,d,s*w*.475,h/2,0,'stone'); }); });
p('setb_parking_lines','주차선 바닥','floor','white painted parking space lines',[6,.03,4.5],function(k,w,h,d){ for(var i=0;i<4;i++){ k.box(w*.025,h,d*.94,(w*.975)*(i/3-.5),h/2,d*.03,'#f0f0e8',NE); } k.box(w,h*.9,d*.035,0,h*.45,-d*.48,'#f0f0e8',NE); E(3,function(i,t){ k.box(w*.18,h,d*.05,t*w*.975,h/2,-d*.3,'#d8b030',NE); }); });

// ───── 매점·가게
p('setb_snack_counter','매점 판매대','floor','school snack shop counter with window',[3.4,2.5,1],function(k,w,h,d){ var ch=h*.4;
  k.box(w,ch,d*.8,0,ch/2,0,'#d8c8a0'); k.box(w*1.02,h*.04,d,0,ch+h*.02,0,'woodD'); k.surf(0,ch+h*.04,d*.1,w*.48,d*.4);
  E(8,function(i,t){ k.box(w*.08,ch*.5,d*.03,t*w*.94,ch*.5,d*.42,pick(BOOK,i)); });
  [-1,1].forEach(function(s){ k.box(w*.05,h*.6,d*.12,s*w*.47,ch+h*.3,-d*.38,'#4a6a52'); });
  k.box(w,h*.16,d*.18,0,h*.92,-d*.38,'#4a7a52'); E(4,function(i,t){ k.box(w*.13,h*.08,d*.03,t*w*.7,h*.92,-d*.27,'paper'); });
  k.box(w*.9,h*.42,d*.06,0,ch+h*.24,-d*.46,'#8a7a66'); for(var j=0;j<2;j++){ var y=ch+h*(.12+j*.19); k.box(w*.9,h*.015,d*.24,0,y,-d*.34,'pale'); E(10,function(i,t){ k.box(w*.065,h*.11,d*.1,t*w*.86,y+h*.065,-d*.32,pick(BOOK,i+j*2)); }); } });
p('setb_snack_rack','과자 진열대','floor','wire rack full of snack bags',[1.2,1.5,.6],function(k,w,h,d){ [-1,1].forEach(function(s){ k.box(w*.04,h,d*.08,s*w*.48,h/2,-d*.42,'metal'); k.box(w*.04,h*.05,d,s*w*.48,h*.025,0,'metal'); });
  for(var j=0;j<4;j++){ var y=h*(.1+j*.235), z=d*(.22-j*.13); k.box(w,h*.03,d*.5,0,y,z,'metal'); E(5,function(i,t){ k.box(w*.16,h*.16,d*.14,t*w*.9,y+h*.095,z+d*.08,pick(['#d84a3a','#e8b830','#3a8ac0','#5aa050','#c060a0'],i+j),{rx:-.25}); }); } });
p('setb_cvs_counter','편의점 계산대 벽','back','convenience store counter with tobacco wall',[2.6,2.4,1],function(k,w,h,d){ k.box(w,h*.58,d*.1,0,h*.71,-d*.45,'#e0e0da');
  for(var j=0;j<4;j++){ var y=h*(.5+j*.11); k.box(w*.9,h*.012,d*.12,0,y,-d*.35,'metal'); E(14,function(i,t){ k.box(w*.045,h*.07,d*.06,t*w*.86,y+h*.045,-d*.35,pick(BOOK,i*3+j)); }); }
  k.box(w,h*.08,d*.14,0,h*.96,-d*.42,'#2a8a5a'); k.box(w*.96,h*.38,d*.4,0,h*.19,d*.28,'#2a8a5a'); k.box(w,h*.03,d*.5,0,h*.395,d*.25,'pale'); k.box(w*.96,h*.05,d*.02,0,h*.27,d*.49,'#e87830'); k.surf(0,h*.41,d*.25,w*.46,d*.2);
  k.box(w*.14,h*.1,d*.14,-w*.22,h*.47,d*.22,'dark'); k.box(w*.1,h*.06,d*.04,-w*.22,h*.49,d*.31,'light',{glow:true}); });
p('setb_ramen_bar','컵라면 시식대','floor','window eating counter with cup noodles',[2.2,1.35,.7],function(k,w,h,d){ var th=h*.7; k.box(w,h*.06,d*.7,-0,th,-d*.1,'woodL'); [-1,1].forEach(function(s){ k.box(w*.04,th,d*.5,s*w*.46,th/2,-d*.1,'metal'); }); k.surf(0,th+h*.03,-d*.1,w*.45,d*.3);
  k.box(w*.2,h*.27,d*.35,w*.36,th+h*.165,-d*.2,'metal'); k.box(w*.12,h*.07,d*.03,w*.36,th+h*.22,-d*.01,'red');
  E(3,function(i){ var x=-w*.36+i*w*.2; k.cyl(w*.045,w*.032,h*.15,x,th+h*.105,-d*.08,pick(['#d84a3a','paper','#e8b830'],i)); k.cyl(w*.048,w*.048,h*.012,x,th+h*.186,-d*.08,'pale'); });
  [-.25,.2].forEach(function(f){ var sr=Math.min(w*.09,d*.15); k.cyl(sr,sr,h*.06,f*w,h*.46,d*.34,'red'); k.cyl(sr*.16,sr*.16,h*.43,f*w,h*.215,d*.34,'metal'); k.cyl(sr*.78,sr*.78,h*.025,f*w,h*.012,d*.34,'metal'); }); });
p('setb_tteok_stand','떡볶이 조리대','floor','tteokbokki pan and fishcake counter',[2.4,1.7,.8],function(k,w,h,d){ var t=h*.52; k.box(w,t,d*.85,0,t/2,0,'#c84a3a'); k.box(w*1.02,h*.04,d,0,t+h*.02,0,'metal'); k.surf(0,t+h*.04,0,w*.48,d*.45);
  k.box(w*.36,h*.09,d*.7,-w*.28,t+h*.085,0,'dark'); k.box(w*.32,h*.02,d*.6,-w*.28,t+h*.14,0,'#d83820'); for(var i=0;i<6;i++) k.cyl(w*.012,w*.012,d*.28,-w*.4+i*w*.048,t+h*.162,((i%2)-.5)*d*.2,'#f0a080',{rx:PI/2,ry:.4*(i%3-1)});
  k.box(w*.24,h*.14,d*.55,w*.05,t+h*.11,0,'metal'); for(var j=0;j<5;j++){ var x=-w*.04+j*w*.045; k.cyl(w*.004,w*.004,h*.22,x,t+h*.28,-d*.05,'woodL'); k.box(w*.032,h*.08,d*.08,x,t+h*.24,-d*.05,'#e0a860'); }
  for(var q=0;q<7;q++) k.sphere(w*.028,w*.25+(q%4)*w*.06,t+h*.075+(q>3?h*.05:0),(q>3?-.12:.08)*d,'#d89830',{sy:.8,seg:6});
  [-1,1].forEach(function(s){ k.box(w*.025,h*.4,d*.05,s*w*.48,t+h*.24,-d*.4,'metal'); }); k.box(w,h*.09,d*.12,0,h*.955,-d*.4,'#e8b830'); E(5,function(i,tt){ k.box(w*.12,h*.04,d*.02,tt*w*.84,h*.955,-d*.32,'#c84a3a'); }); k.box(w*.9,h*.16,d*.02,0,h*.28,d*.44,'paper'); });
p('setb_menu_strips','벽 가격표','back','row of paper menu strips on wall',[3.2,1,.05],function(k,w,h,d){ k.box(w,h*.14,d,0,h*.93,0,'#c84a3a'); E(11,function(i,t){ k.box(w*.07,h*.82,d*.6,t*w*.96,h*.43,-d*.1,i%3?'paper':'#f0d850'); for(var j=0;j<4;j++) k.box(w*.032,h*.07,d*.3,t*w*.96,h*(.7-j*.16),d*.3,j===3?'red':'dark',NE); }); });
p('setb_snack_table','분식집 식탁','floor','small diner table with red stools',[1.8,.76,.8],function(k,w,h,d){ var tw=w*.52; k.box(tw,h*.08,d,0,h*.96,0,'#e8d8b0'); G.legs(k,tw*.9,h*.92,d*.85,w*.025,'metal'); k.surf(0,h,0,tw/2,d/2);
  [-1,1].forEach(function(s){ k.cyl(w*.09,w*.09,h*.1,s*w*.4,h*.58,0,'red'); k.cyl(w*.065,w*.085,h*.53,s*w*.4,h*.265,0,'#a03a30',{seg:8}); }); });
p('setb_cafe_window','카페 큰 창','back','wide cafe window with street view',[3.6,2.5,.15],function(k,w,h,d){ k.box(w*.97,h*.94,d*.2,0,h/2,-d*.38,'#bcd8e8');
  E(6,function(i,t){ var bh=h*pick([.34,.5,.42,.6,.38,.48],i); k.box(w*.13,bh,d*.1,t*w*.9,bh/2+h*.05,-d*.22,i%2?'stone':'pale'); });
  for(var i=0;i<=3;i++) k.box(w*.025,h,d*.7,(w*.975)*(i/3-.5),h/2,0,'woodD'); [0,.76,1].forEach(function(f){ k.box(w,h*.04,d,0,h*.02+h*.96*f,0,'woodD'); }); });
p('setb_pendant','펜던트 조명','air','hanging cone pendant cafe lamps',[1.8,.9,.4],function(k,w,h,d){ [-.38,0,.38].forEach(function(f,i){ var y=h*(i===1?.05:.2); k.cyl(w*.006,w*.006,h-y,f*w,(h+y)/2+h*.1,0,'dark'); k.cyl(Math.min(w*.035,d*.15),Math.min(w*.11,d*.48),h*.28,f*w,y+h*.14,0,'#2a4a4a'); k.sphere(Math.min(w*.04,d*.2,h*.05),f*w,y+h*.04,0,'light',{glow:true}); }); k.light(0,h*.1,0,.5,4); });
p('setb_cafe_set','2인 카페 자리','floor','small cafe table with two chairs',[1.8,.9,.7],function(k,w,h,d){ k.cyl(w*.2,w*.2,h*.06,0,h*.8,0,'woodL',{sz:d/w*2}); k.cyl(w*.018,w*.018,h*.77,0,h*.39,0,'dark'); k.cyl(Math.min(w*.1,d*.36),Math.min(w*.12,d*.42),h*.04,0,h*.02,0,'dark'); k.surf(0,h*.83,0,w*.17,d*.3);
  [-1,1].forEach(function(s){ var x=s*w*.34; seat(k,x,0,w*.22,h,d*.6,'wood','dark'); k.box(w*.03,h*.48,d*.6,x+s*w*.125,h*.76,0,'wood'); });
  k.cyl(w*.025,w*.02,h*.12,-w*.07,h*.89,0,'paper'); k.cyl(w*.025,w*.02,h*.12,w*.07,h*.89,d*.08,'paper'); });

// ───── 화장실
p('setb_toilet_stalls','화장실 칸막이','back','row of public toilet stall doors',[3.6,2.1,.3],function(k,w,h,d){ var c=n(w/.9,2,6), cw=w/c; k.box(w*.98,h*.84,d*.1,0,h*.52,-d*.4,'#3a4a52');
  for(var i=0;i<=c;i++) k.box(w*.025,h*.96,d,(w*.975)*(i/c-.5),h*.48,0,'metal');
  for(var j=0;j<c;j++){ var x=-w/2+cw*(j+.5), open=j===1; k.box(cw*(open?.3:.86),h*.78,d*.12,x-(open?cw*.27:0),h*.52,d*.3,'#8ab0b8'); k.box(cw*.07,h*.03,d*.1,x+(open?-cw*.17:cw*.28),h*.5,d*.42,'dark'); if(!open) k.box(cw*.1,h*.04,d*.05,x+cw*.28,h*.56,d*.38,j%2?'red':'green'); }
  k.box(w,h*.06,d*.5,0,h*.97,d*.15,'metal'); });
p('setb_sink_row','세면대와 긴 거울','back','long washbasin counter with wide mirror',[2.8,2,.6],function(k,w,h,d){ var t=h*.42; k.box(w,h*.08,d,0,t,0,'stone'); k.box(w*.96,h*.12,d*.1,0,t-h*.1,d*.4,'stone'); [-1,1].forEach(function(s){ k.box(w*.04,t,d*.7,s*w*.47,t/2,-d*.1,'stone'); });
  k.box(w,h*.46,d*.08,0,h*.76,-d*.45,'metal'); k.box(w*.95,h*.41,d*.04,0,h*.76,-d*.39,'#cfe4ec'); k.poly([[-w*.32,-h*.17],[-w*.24,-h*.17],[-w*.1,h*.17],[-w*.18,h*.17]],d*.01,0,h*.76,-d*.365,'#eef8fc',NE);
  E(3,function(i,tt){ var x=tt*w*.92; k.cyl(w*.1,w*.075,h*.035,x,t+h*.055,d*.08,'pale',{sz:d/w*2.4}); k.cyl(w*.008,w*.008,h*.1,x,t+h*.09,-d*.25,'metal'); k.box(w*.016,h*.015,d*.22,x,t+h*.14,-d*.15,'metal'); k.cyl(w*.015,w*.015,h*.18,x,h*.2,-d*.2,'metal'); k.box(w*.035,h*.07,d*.1,x+w*.12,h*.64,-d*.3,'paper'); }); });
p('setb_sink_side','옆벽 세면대와 거울','floor','side wall washbasins with long mirror, deep',[.6,2,3],function(k,w,h,d){ var t=h*.42; k.box(w,h*.07,d,0,t,0,'stone'); k.box(w*.1,h*.12,d,w*.45,t-h*.09,0,'stone');
  k.box(w*.08,h*.5,d,-w*.46,h*.74,0,'metal'); k.box(w*.04,h*.43,d*.95,-w*.4,h*.74,0,'#cfe4ec'); [-1,1].forEach(function(s){ k.box(w*.8,t,d*.03,-w*.08,t/2,s*d*.48,'stone'); });
  E(3,function(i,tt){ var z=tt*d*.92; k.cyl(w*.3,w*.22,h*.04,w*.08,t+h*.055,z,'pale',{sz:Math.min(1.4,d*.12/(w*.3))}); k.box(w*.28,h*.015,d*.015,-w*.22,t+h*.13,z,'metal'); k.cyl(w*.03,w*.03,h*.09,-w*.34,t+h*.08,z,'metal'); k.cyl(w*.05,w*.05,h*.2,-w*.15,h*.29,z,'metal'); k.box(w*.14,h*.08,d*.035,-w*.33,h*.62,z+d*.12,'paper'); }); });
p('setb_urinals','소변기 줄','back','row of wall urinals with dividers',[2.4,1.4,.45],function(k,w,h,d){ E(3,function(i,t){ var x=t*w*.94; k.box(w*.15,h*.55,d*.4,x,h*.5,-d*.25,'pale'); k.box(w*.11,h*.36,d*.06,x,h*.55,-d*.02,'#b8c8d0'); k.cyl(w*.09,w*.05,h*.18,x,h*.2,-d*.1,'pale',{sz:d/w*3}); k.cyl(w*.008,w*.008,h*.14,x,h*.84,-d*.35,'metal'); k.box(w*.04,h*.05,d*.16,x,h*.9,-d*.3,'metal'); k.box(w*.02,h*.12,d*.2,x,h*.06,-d*.38,'metal'); });
  [-1,1].forEach(function(s){ k.box(w*.025,h*.75,d*.8,s*w*.163,h*.62,-d*.1,'metal'); k.box(w*.025,h,d*.1,s*w*.485,h*.5,-d*.43,'metal'); }); });
p('setb_mop_bucket','대걸레와 양동이','floor','mop leaning in cleaning bucket',[.7,1.4,.5],function(k,w,h,d){ var br=Math.min(w*.34,d*.46); k.cyl(br,br*.76,h*.25,-w*.12,h*.125,0,'#3a7ab0'); k.cyl(br*1.05,br*1.05,h*.02,-w*.12,h*.26,0,'metal'); G.bar(k,-w*.12,h*.2,w*.42,h*.98,w*.05,0,'woodL'); k.cyl(br*.3,br*.65,h*.12,-w*.13,h*.27,0,'paper',{seg:8}); k.box(w*.16,h*.04,d*.4,w*.34,h*.02,0,'red'); k.poly([[-w*.06,0],[w*.06,0],[0,h*.34]],d*.2,w*.34,h*.04,0,'#e8b830'); });

// ───── 학교 바깥
p('setb_school_building','학교 본관','floor','long school building with rows of windows',[16,9,3],function(k,w,h,d){ k.box(w*.98,h*.84,d*.8,0,h*.42,-d*.05,'#e4d8bc'); k.box(w,h*.03,d*.9,0,h*.855,-d*.03,'#8a5a3a');
  for(var j=0;j<3;j++){ var y=h*(.14+j*.27); E(10,function(i,t){ if(Math.abs(t)<.08&&j===0) return; k.box(w*.068,h*.16,d*.04,t*w*.96,y,d*.36,'#6a8aa8'); k.box(w*.004,h*.16,d*.05,t*w*.96,y,d*.37,'pale',NE); }); k.box(w*.99,h*.018,d*.07,0,y+h*.115,d*.37,'#b89a74'); }
  k.box(w*.15,h*.96,d*.86,0,h*.48,-d*.02,'#b86a4a'); k.cyl(w*.035,w*.035,d*.04,0,h*.82,d*.43,'paper',{rx:PI/2,seg:20}); k.box(w*.004,h*.045,d*.02,0,h*.84,d*.47,'dark'); k.box(w*.022,h*.008,d*.02,w*.01,h*.82,d*.47,'dark');
  k.box(w*.1,h*.2,d*.05,0,h*.1,d*.42,'night'); k.box(w*.18,h*.025,d*.18,0,h*.23,d*.41,'paper'); [.45,.62].forEach(function(f){ k.box(w*.09,h*.09,d*.04,0,h*f,d*.43,'#6a8aa8'); }); k.poly([[-w*.085,0],[w*.085,0],[0,h*.04]],d*.8,0,h*.96,-d*.02,'#8a5a3a'); });
p('setb_school_gate','학교 정문','floor','school main gate pillars with sliding gate',[8,2.8,.8],function(k,w,h,d){ [-1,1].forEach(function(s){ var x=s*w*.28; k.box(w*.09,h*.9,d*.8,x,h*.45,0,'#b86a4a'); k.box(w*.11,h*.1,d,x,h*.95,0,'stone'); k.box(w*.04,h*.5,d*.04,x,h*.55,d*.42,'paper'); for(var q=0;q<4;q++) k.box(w*.022,h*.065,d*.02,x,h*(.71-q*.105),d*.46,'dark');
    k.box(w*.18,h*.5,d*.5,s*w*.41,h*.25,0,'stone'); k.box(w*.19,h*.05,d*.6,s*w*.41,h*.525,0,'dark'); for(var i=0;i<4;i++) k.box(w*.008,h*.5,d*.1,x+s*w*(-.005+.05+i*.04),h*.76-h*.0,-d*.0,'dark'); k.box(w*.18,h*.02,d*.12,s*w*.41,h*.98,0,'dark'); });
  for(var j=0;j<5;j++) k.box(w*.009,h*.62,d*.1,w*(.22-j*.025),h*.33,-d*.38,'#4a5a6a'); [.08,.4,.62].forEach(function(f){ k.box(w*.125,h*.025,d*.1,w*.17,h*f,-d*.38,'#4a5a6a'); }); });
p('setb_chain_fence','철망 울타리','floor','chain link wire fence panel',[4,2,.15],function(k,w,h,d){ [-1,-.333,.333,1].forEach(function(s){ k.cyl(Math.min(w*.012,d*.45),Math.min(w*.012,d*.45),h,s*w*.485,h/2,0,'metal',{seg:8}); }); [.06,.96].forEach(function(f){ k.box(w,h*.025,d*.3,0,h*f,0,'metal'); });
  E(14,function(i,t){ var len=Math.min(h*.88,w*.2); G.bar(k,t*w*.94-len*.18,h*.07,t*w*.94+len*.18,h*.95,h*.007,d*.1,'stone'); G.bar(k,t*w*.94+len*.18,h*.07,t*w*.94-len*.18,h*.95,h*.007,-d*.1,'stone'); }); });
p('setb_desk_junk','쌓아둔 폐책상','floor','pile of discarded school desks and chairs',[2.4,1.8,1],function(k,w,h,d){ function desk(x,y,z,rz,flip){ k.box(w*.28,h*.05,d*.55,x,y+(flip?h*.02:h*.34),z,'woodL',{rz:rz}); [-1,1].forEach(function(s){ k.box(w*.02,h*.34,d*.05,x+s*w*.12,y+h*.18,z+d*.2,'metal',{rz:rz}); k.box(w*.02,h*.34,d*.05,x+s*w*.12,y+h*.18,z-d*.2,'metal',{rz:rz}); }); }
  desk(-w*.33,0,0,0,false); desk(0,0,d*.12,0,false); desk(w*.32,0,-d*.1,0,false); desk(-w*.17,h*.37,-d*.1,0,true); desk(w*.15,h*.38,0,.18,false); desk(-w*.02,h*.64,-d*.05,-.12,true); G.bar(k,w*.2,h*.02,w*.44,h*.7,w*.025,d*.35,'woodD'); G.bar(k,-w*.46,h*.38,-w*.28,h*.7,w*.025,d*.1,'metal'); });
p('setb_storage_shed','창고 컨테이너','floor','corrugated metal storage shed with door',[3.6,2.6,2],function(k,w,h,d){ k.box(w*.94,h*.88,d*.88,0,h*.44,0,'#7a9a8a'); k.box(w,h*.07,d,0,h*.915,0,'#4a5a56'); k.box(w*.7,h*.06,d*.6,0,h*.97,0,'#5a6a66'); E(10,function(i,t){ k.box(w*.025,h*.84,d*.03,t*w*.9,h*.44,d*.45,'#6a8a7a'); }); k.box(w*.28,h*.68,d*.04,-w*.15,h*.34,d*.47,'#5a6a66'); k.box(w*.03,h*.05,d*.03,-w*.05,h*.35,d*.5,'brass'); k.box(w*.22,h*.22,d*.05,w*.25,h*.56,d*.47,'night'); });
p('setb_fountain','원형 분수대','floor','round stone garden fountain',[2.8,1.8,2.8],function(k,w,h,d){ var s=d/w; k.cyl(w*.5,w*.48,h*.22,0,h*.11,0,'stone',{sz:s,seg:28}); k.cyl(w*.44,w*.44,h*.02,0,h*.23,0,'#6ab0d0',{sz:s,seg:28}); k.cyl(w*.08,w*.11,h*.45,0,h*.45,0,'stone',{sz:s}); k.cyl(w*.25,w*.1,h*.12,0,h*.69,0,'stone',{sz:s,seg:22}); k.cyl(w*.22,w*.22,h*.015,0,h*.757,0,'#6ab0d0',{sz:s}); k.cyl(w*.02,w*.03,h*.24,0,h*.86,0,'#d8f0f8',NE); k.sphere(Math.min(w*.04,h*.04),0,h*.96,0,'#d8f0f8',{seg:8,edge:false});
  for(var i=0;i<8;i++){ var a=i/8*PI*2; k.cyl(w*.008,w*.018,h*.46,Math.cos(a)*w*.26,h*.49,Math.sin(a)*d*.26,'#c0e4f0',NE); } });
p('setb_motto_stone','교훈석','floor','engraved school motto stone monument',[1.8,1.6,.8],function(k,w,h,d){ k.box(w,h*.2,d,0,h*.1,0,'stone'); k.box(w*.84,h*.08,d*.75,0,h*.24,0,'dark'); k.poly([[-w*.36,0],[w*.36,0],[w*.4,h*.45],[w*.2,h*.7],[-w*.12,h*.72],[-w*.38,h*.52]],d*.4,0,h*.28,0,'#8a8a86'); for(var i=0;i<4;i++) k.box(w*.08,h*.13,d*.03,w*(-.21+i*.14),h*.62,d*.22,'dark'); for(var j=0;j<5;j++) k.box(w*.05,h*.05,d*.03,w*(-.2+j*.1),h*.42,d*.22,'paper',NE); });
p('setb_parking_sign','주차 안내판','floor','blue P parking sign post',[.7,2.4,.2],function(k,w,h,d){ k.cyl(w*.05,w*.05,h*.7,0,h*.35,0,'metal'); k.cyl(w*.2,w*.22,h*.03,0,h*.015,0,'dark',{sz:d/w}); k.box(w,h*.3,d*.35,0,h*.85,0,'#2a5ab0'); var z=d*.2; k.box(w*.1,h*.22,d*.1,-w*.16,h*.85,z,'#ffffff'); k.box(w*.34,h*.032,d*.1,w*.02,h*.944,z,'#ffffff'); k.box(w*.34,h*.032,d*.1,w*.02,h*.845,z,'#ffffff'); k.box(w*.09,h*.12,d*.1,w*.18,h*.894,z,'#ffffff'); });

// ───── 강당·자습실·기숙사
p('setb_aud_stage','강당 무대','back','auditorium stage with red curtains',[9,4.6,1.4],function(k,w,h,d){ var sh=h*.2; k.box(w,sh,d,0,sh/2,0,'wood'); k.box(w*1.01,h*.025,d*1.02,0,sh+h*.012,0,'woodD'); k.surf(0,sh+h*.025,0,w*.4,d*.45); E(8,function(i,t){ k.box(w*.09,sh*.7,d*.02,t*w*.95,sh*.45,d*.51,'woodD'); });
  k.box(w*.74,h*.62,d*.05,0,h*.52,-d*.47,'#5a2a2a'); [-1,1].forEach(function(s){ for(var i=0;i<5;i++) k.cyl(Math.min(w*.022,d*.09),Math.min(w*.034,d*.13),h*.66,s*w*(.285+i*.043),h*.555,-d*.28+(i%2)*d*.08,i%2?'#a82a30':'#8a1e28',{seg:8}); k.box(w*.015,h*.8,d*.2,s*w*.49,h*.6,-d*.2,'woodD'); });
  k.box(w,h*.1,d*.35,0,h*.94,-d*.25,'#8a1e28'); E(9,function(i,t){ k.cyl(Math.min(w*.055,h*.1),Math.min(w*.055,h*.1),d*.06,t*w*.9,h*.885,-d*.1,'#a82a30',{rx:PI/2,sy:1,seg:10}); });
  k.box(w*.42,h*.09,d*.04,0,h*.73,-d*.4,'paper'); for(var q=0;q<7;q++) k.box(w*.03,h*.045,d*.02,w*(-.15+q*.05),h*.73,-d*.37,'#2a3a8a'); });
p('setb_chair_row','접이식 의자 줄','floor','row of folding assembly chairs',[2.6,.85,.55],function(k,w,h,d){ var c=n(w/.52,2,8), cw=w/c; for(var i=0;i<c;i++){ var x=-w/2+cw*(i+.5); k.box(cw*.82,h*.07,d*.75,x,h*.5,-d*.05,'#5a6a8a'); k.box(cw*.8,h*.26,d*.07,x,h*.86,d*.4,'#4a5a7a'); [-1,1].forEach(function(s){ k.box(cw*.06,h*.75,d*.06,x+s*cw*.36,h*.375,d*.4,'metal'); k.box(cw*.06,h*.48,d*.06,x+s*cw*.36,h*.24,-d*.4,'metal'); }); } });
p('setb_study_carrel','독서실 책상','floor','study carrel desk with partitions and lamp',[1,1.35,.9],function(k,w,h,d){ var t=h*.55; k.box(w*.96,h*.04,d*.6,0,t,-d*.2,'woodL'); k.surf(0,t+h*.02,-d*.2,w*.42,d*.28);
  [-1,1].forEach(function(s){ k.box(w*.045,h,d*.64,s*w*.478,h/2,-d*.18,'#7a8a7a'); }); k.box(w*.92,h*.46,d*.04,0,h*.77,-d*.48,'#8a9a8a'); k.box(w*.9,h*.025,d*.2,0,h*.86,-d*.38,'woodL'); E(5,function(i,tt){ k.box(w*.07,h*.1,d*.14,tt*w*.5-w*.15,h*.92,-d*.39,pick(BOOK,i)); });
  k.box(w*.34,h*.02,d*.1,w*.18,h*.78,-d*.4,'light',{glow:true}); k.box(w*.28,h*.012,d*.2,-w*.08,t+h*.027,-d*.1,'paper');
  seat(k,0,d*.28,w*.46,h*.62,d*.34,'#4a5a8a','metal'); k.box(w*.46,h*.18,d*.05,0,h*.52,d*.46,'#4a5a8a'); [-1,1].forEach(function(s){ k.box(w*.035,h*.18,d*.04,s*w*.18,h*.37,d*.45,'metal'); }); });
p('setb_dorm_desk','책꽂이 달린 책상','back','dorm desk with hutch shelves and lamp',[1.3,1.9,.65],function(k,w,h,d){ var t=h*.39; k.box(w,h*.035,d,0,t,0,'woodL'); k.surf(0,t+h*.018,d*.05,w*.45,d*.4); [-1,1].forEach(function(s){ k.box(w*.04,t,d*.9,s*w*.47,t/2,0,'wood'); k.box(w*.035,h-t,d*.35,s*w*.48,(h+t)/2,-d*.32,'wood'); });
  k.box(w*.32,t*.9,d*.8,w*.28,t*.45,-d*.04,'wood'); [.25,.6].forEach(function(f){ k.box(w*.1,h*.015,d*.04,w*.28,t*f+h*.05,d*.38,'metal'); });
  [.66,.83,.98].forEach(function(f){ k.box(w*.96,h*.025,d*.35,0,h*f,-d*.32,'wood'); }); for(var j=0;j<2;j++) E(8,function(i,tt){ if((i+j*3)%7===5) return; var bh=h*(.09+((i*3+j)%3)*.015); k.box(w*.075,bh,d*.24,tt*w*.86,h*(.673+j*.17)+bh/2,-d*.3,pick(BOOK,i+j*2)); });
  k.cyl(w*.07,w*.07,h*.015,-w*.3,t+h*.03,-d*.15,'dark'); G.bar(k,-w*.3,t+h*.03,-w*.36,t+h*.17,w*.025,-d*.15,'dark'); k.cyl(Math.min(w*.04,d*.09),Math.min(w*.09,d*.18),h*.06,-w*.31,t+h*.19,-d*.1,'#e8b830',{rz:.5}); seat(k,-w*.12,d*.35,w*.34,h*.5,d*.28,'#4a5a8a','metal'); });
p('setb_dorm_wall','방문 늘어선 벽','floor','corridor side wall with numbered doors',[.14,2.5,8],function(k,w,h,d){ k.box(w*.5,h,d,0,h/2,0,'#e0d8c4'); var c=n(d/2,2,6), cd=d/c;
  for(var i=0;i<c;i++){ var z=-d/2+cd*(i+.5); k.box(w*.7,h*.86,cd*.56,0,h*.43,z,'woodD'); k.box(w*.82,h*.82,cd*.48,0,h*.41,z,'wood'); k.box(w*.94,h*.05,cd*.2,0,h*.66,z,'paper'); k.box(w,h*.025,cd*.05,0,h*.42,z+cd*.16,'brass'); k.box(w*.9,h*.07,cd*.12,0,h*.77,z+cd*.37,'#3a6ea5'); }
  k.box(w*.75,h*.07,d,0,h*.035,0,'#7a6a58'); k.box(w*.75,h*.025,d,0,h*.93,0,'#7a6a58'); });
p('setb_uniform_hanger','교복 걸이','floor','school uniform on a clothes stand',[.7,1.7,.4],function(k,w,h,d){ k.cyl(w*.03,w*.03,h*.9,0,h*.45,-d*.15,'woodD'); k.box(w*.7,h*.03,d*.12,0,h*.015,0,'woodD'); k.box(w*.1,h*.03,d,0,h*.015,0,'woodD'); k.sphere(w*.06,0,h*.96,-d*.15,'woodD',{seg:8});
  k.poly([[-w*.32,0],[w*.32,0],[w*.4,h*.32],[w*.12,h*.4],[-w*.12,h*.4],[-w*.4,h*.32]],d*.35,0,h*.48,d*.05,'#2a3458'); k.poly([[-w*.1,0],[w*.1,0],[0,-h*.18]],d*.03,0,h*.875,d*.25,'paper'); k.poly([[-w*.035,0],[0,-h*.17],[w*.035,0]],d*.03,0,h*.86,d*.29,'red');
  [-1,1].forEach(function(s){ k.box(w*.13,h*.34,d*.2,s*w*.43,h*.6,d*.05,'#2a3458',{rz:s*.1}); k.box(w*.18,h*.36,d*.16,s*w*.12,h*.26,d*.02,'#4a4e5a'); }); });
p('setb_posters','방 포스터','back','group of posters pinned on wall',[1.5,.95,.04],function(k,w,h,d){ k.box(w*.36,h,d*.4,-w*.32,h*.5,-d*.2,'#2a3a6a'); var pr=Math.min(w*.09,h*.18); k.sphere(pr,-w*.32,h*.62,0,'#e8b830',{sz:d*.3/pr,edge:false}); k.box(w*.28,h*.09,d*.2,-w*.32,h*.2,d*.2,'paper');
  k.box(w*.3,h*.7,d*.4,w*.04,h*.6,-d*.2,'#c84a3a'); k.poly([[-w*.11,0],[w*.11,0],[0,h*.32]],d*.2,w*.04,h*.45,d*.15,'paper'); k.box(w*.24,h*.55,d*.4,w*.37,h*.34,-d*.2,'paper'); for(var i=0;i<4;i++) k.box(w*.17,h*.04,d*.2,w*.37,h*(.5-i*.1),d*.15,'#4a7a52'); k.box(w*.18,h*.14,d*.4,w*.36,h*.84,-d*.1,'#e8d850',{rz:.12}); });
p('setb_rug','러그','floor','flat rectangular room rug',[2.2,.03,1.6],function(k,w,h,d){ k.box(w,h*.6,d,0,h*.3,0,'#8a4a52',NE); k.box(w*.86,h*.3,d*.82,0,h*.72,0,'#d8c8a8',NE); k.box(w*.62,h*.2,d*.55,0,h*.9,0,'#a86a62',NE); });
p('setb_tv_wall','거실 티브이장','back','wide TV on low media cabinet',[3,1.9,.5],function(k,w,h,d){ var t=h*.26; k.box(w,t,d*.9,0,t/2,0,'woodL'); k.box(w*1.01,h*.025,d,0,t+h*.012,0,'woodD'); E(4,function(i,tt){ k.box(w*.22,t*.7,d*.03,tt*w*.96,t*.5,d*.47,i%3?'night':'wood'); }); k.surf(0,t+h*.025,0,w*.47,d*.45);
  k.box(w*.62,h*.52,d*.1,0,h*.66,-d*.35,'dark'); k.box(w*.59,h*.47,d*.02,0,h*.66,-d*.28,'#3a5a7a',{glow:true}); k.poly([[-w*.18,-h*.2],[-w*.1,-h*.2],[w*.06,h*.2],[-w*.02,h*.2]],d*.01,0,h*.66,-d*.26,'#6a8aaa',NE); k.box(w*.04,h*.12,d*.1,0,t+h*.07,-d*.3,'dark');
  [-1,1].forEach(function(s){ k.box(w*.08,h*.4,d*.4,s*w*.41,t+h*.22,-d*.15,'night'); k.cyl(w*.025,w*.025,d*.05,s*w*.41,t+h*.14,d*.07,'metal',{rx:PI/2}); k.box(w*.14,h*.16,d*.06,s*w*.41,h*.91,-d*.43,'paper'); }); });

// ───── 버스·지하철
function carSide(k,w,h,d,body,seatC,bench){ var c=n(d/1.7,2,6), cd=d/c; k.box(w*.3,h*.38,d,0,h*.19,0,body); k.box(w*.3,h*.16,d,0,h*.92,0,body); k.box(w*.12,h*.48,d,0,h*.6,0,'#bcd8e8',NE);
  for(var i=0;i<=c;i++) k.box(w*.5,h*.5,d*.022,0,h*.61,(d*.978)*(i/c-.5),body);
  k.box(w*.6,h*.025,d,0,h*.37,0,'metal'); k.box(w*.6,h*.025,d,0,h*.845,0,'metal'); k.box(w*.4,h*.012,d,0,h*.74,0,'metal',NE);
  for(var j=0;j<c;j++){ var z=-d/2+cd*(j+.5); if(bench){ if(j%3===1){ k.box(w*.55,h*.78,cd*.82,0,h*.39,z,'metal'); [-1,1].forEach(function(s){ k.box(w*.62,h*.42,cd*.32,0,h*.54,z+s*cd*.19,'night'); }); k.box(w*.66,h*.76,cd*.025,0,h*.39,z,'dark'); } else { k.box(w,h*.07,cd*.94,0,h*.19,z,seatC); k.box(w*.6,h*.17,cd*.94,0,h*.31,z,seatC); k.box(w*.8,h*.15,cd*.8,0,h*.08,z,'metal'); [-1,1].forEach(function(s){ k.box(w,h*.24,cd*.035,0,h*.31,z+s*cd*.49,'metal'); }); k.box(w*.5,h*.09,cd*.6,0,h*.9,z,'paper'); } } else k.box(w*.5,h*.05,cd*.4,0,h*.9,z,pick(['paper','light','#e8b830'],j)); } }
p('setb_bus_side','버스 옆면 창','floor','bus interior side wall with windows',[.14,2.35,6],function(k,w,h,d){ carSide(k,w,h,d,'#d8dcd8','#3a5a8a',false); });
p('setb_metro_side','전동차 옆면 좌석','floor','subway car side with long bench and doors',[.5,2.4,8],function(k,w,h,d){ carSide(k,w,h,d,'#d4d8dc','#7a3a4a',true); });
p('setb_bus_seat','버스 2인 좌석','floor','pair of high back bus seats',[.95,1.25,.7],function(k,w,h,d){ [-1,1].forEach(function(s){ var x=s*w*.25; k.box(w*.45,h*.1,d*.68,x,h*.37,d*.12,'#3a5a8a'); k.box(w*.44,h*.52,d*.15,x,h*.66,-d*.28,'#3a5a8a'); k.box(w*.34,h*.15,d*.18,x,h*.84,-d*.27,'#2a4468'); k.box(w*.3,h*.05,d*.1,x,h*.975,-d*.3,'metal'); [-1,1].forEach(function(q){ k.box(w*.03,h*.08,d*.07,x+q*w*.12,h*.94,-d*.3,'metal'); }); });
  k.box(w*.1,h*.32,d*.12,0,h*.16,0,'metal'); k.box(w*.55,h*.03,d*.4,0,h*.015,0,'dark'); k.box(w,h*.04,d*.06,0,h*.31,d*.1,'metal'); k.box(w*.05,h*.06,d*.5,w*.48,h*.52,0,'dark'); });
p('setb_bus_rear','버스 뒷좌석과 뒷창','back','bus rear bench row under back window',[2.6,2.3,.8],function(k,w,h,d){ k.box(w,h,d*.08,0,h/2,-d*.46,'#d8dcd8'); k.box(w*.84,h*.34,d*.04,0,h*.7,-d*.4,'#bcd8e8'); k.box(w*.02,h*.34,d*.06,0,h*.7,-d*.38,'metal'); [.52,.88].forEach(function(f){ k.box(w*.88,h*.025,d*.08,0,h*f,-d*.38,'dark'); });
  k.box(w*.98,h*.17,d*.75,0,h*.085,d*.02,'metal'); E(5,function(i,t){ var x=t*w*.97; k.box(w*.185,h*.08,d*.65,x,h*.21,d*.1,'#3a5a8a'); k.box(w*.18,h*.3,d*.18,x,h*.39,-d*.28,'#3a5a8a'); k.box(w*.12,h*.07,d*.2,x,h*.49,-d*.27,'#2a4468'); }); k.box(w*.3,h*.06,d*.03,w*.2,h*.94,-d*.39,'dark'); });
p('setb_hand_straps','손잡이 줄','air','overhead rail with hanging hand straps',[.2,.55,4],function(k,w,h,d){ k.cyl(w*.1,w*.1,d,0,h*.94,0,'metal',{rx:PI/2,seg:8}); var c=n(d/.55,3,10); for(var i=0;i<c;i++){ var z=-d/2+d*(i+.5)/c; k.box(w*.18,h*.55,h*.045,0,h*.65,z,'paper'); k.torus(h*.17,h*.035,0,h*.21,z,'#e8b830',{sx:w*.4/(h*.17)}); } [-1,1].forEach(function(s){ k.box(w*.12,h*.12,h*.1,0,h*.99,s*d*.46,'metal'); }); });
p('setb_grab_pole','하차벨 손잡이 기둥','floor','yellow vehicle grab pole with stop button',[.3,2.35,.3],function(k,w,h,d){ k.cyl(w*.09,w*.09,h,0,h/2,0,'#e8b830',{seg:10}); k.cyl(Math.min(w*.28,d*.45),Math.min(w*.3,d*.48),h*.02,0,h*.01,0,'metal'); k.cyl(Math.min(w*.22,d*.36),Math.min(w*.22,d*.36),h*.02,0,h*.99,0,'metal'); k.box(w*.5,h*.09,d*.4,0,h*.55,d*.05,'#e8b830'); k.cyl(w*.14,w*.14,d*.1,0,h*.56,d*.28,'red',{rx:PI/2}); G.bar(k,-w*.48,h*.43,w*.48,h*.43,w*.1,0,'#e8b830'); });
p('setb_metro_end','객차 연결문','back','subway car end door with route map',[2.8,2.4,.2],function(k,w,h,d){ k.box(w,h,d*.4,0,h/2,-d*.3,'#d4d8dc'); k.box(w*.36,h*.8,d*.3,0,h*.4,0,'metal'); k.box(w*.28,h*.46,d*.1,0,h*.53,d*.2,'night'); k.box(w*.04,h*.1,d*.16,w*.13,h*.36,d*.25,'dark'); k.box(w*.44,h*.1,d*.2,0,h*.89,0,'dark'); k.box(w*.34,h*.05,d*.08,0,h*.89,d*.14,'#e87830',{glow:true});
  [-1,1].forEach(function(s){ k.box(w*.24,h*.44,d*.2,s*w*.34,h*.57,-d*.05,'paper'); k.box(w*.18,h*.015,d*.08,s*w*.34,h*.64,d*.1,'#4a9a52'); for(var i=0;i<4;i++) k.sphere(Math.min(w*.012,d*.25),s*w*.34+w*(-.07+i*.047),h*.64,d*.18,'dark',{seg:6,edge:false}); k.box(w*.16,h*.1,d*.06,s*w*.34,h*.46,d*.1,'#3a6ea5'); k.box(w*.09,h*.18,d*.5,s*w*.34,h*.12,d*.2,'red'); }); });

// ───── 놀거리
p('setb_pc_station','게임용 컴퓨터 자리','floor','gaming desk with monitor and racing chair',[1.15,1.35,1.2],function(k,w,h,d){ var t=h*.55; k.box(w,h*.04,d*.5,0,t,-d*.25,'night'); [-1,1].forEach(function(s){ k.box(w*.04,t,d*.45,s*w*.47,t/2,-d*.25,'dark'); }); k.surf(0,t+h*.02,-d*.2,w*.45,d*.22);
  k.box(w*.04,h*.12,d*.04,0,t+h*.07,-d*.4,'metal'); k.box(w*.74,h*.34,d*.05,0,t+h*.28,-d*.38,'dark'); k.box(w*.68,h*.29,d*.015,0,t+h*.28,-d*.345,'#4a9ae8',{glow:true}); k.poly([[-w*.2,-h*.1],[w*.04,h*.06],[w*.12,-h*.02],[w*.24,-h*.1]],d*.008,0,t+h*.28,-d*.33,'#8a4ad0',{glow:true,edge:false});
  k.box(w*.42,h*.02,d*.13,-w*.08,t+h*.03,-d*.12,'#30c8c0',{glow:true}); k.box(w*.08,h*.025,d*.08,w*.27,t+h*.033,-d*.12,'red'); k.box(w*.2,h*.35,d*.35,w*.32,h*.18,-d*.27,'dark'); k.box(w*.02,h*.28,d*.015,w*.32,h*.18,-d*.085,'#e840a0',{glow:true});
  var z=d*.25; k.box(w*.48,h*.08,d*.36,0,h*.35,z,'dark'); k.poly([[-w*.2,0],[w*.2,0],[w*.26,h*.34],[w*.16,h*.4],[w*.14,h*.52],[-w*.14,h*.52],[-w*.16,h*.4],[-w*.26,h*.34]],d*.1,0,h*.4,z+d*.18,'dark'); [-1,1].forEach(function(s){ k.box(w*.055,h*.44,d*.015,s*w*.11,h*.65,z+d*.24,'red'); k.box(w*.08,h*.04,d*.28,s*w*.28,h*.47,z,'night'); }); k.cyl(w*.035,w*.035,h*.3,0,h*.17,z,'metal'); k.box(w*.46,h*.03,d*.05,0,h*.03,z,'metal'); k.box(w*.06,h*.03,d*.34,0,h*.03,z,'metal'); });
p('setb_game_banner','게임 광고판','back','glowing game advertisement banners',[3,1,.08],function(k,w,h,d){ E(3,function(i,t){ var x=t*w*.99; k.box(w*.31,h,d*.4,x,h/2,-d*.3,'dark'); k.box(w*.28,h*.88,d*.2,x,h/2,0,pick(['#2a4a9a','#8a2a6a','#2a7a6a'],i),{glow:true}); k.poly([[-w*.07,0],[0,h*.45],[w*.03,h*.2],[w*.08,h*.35],[w*.1,0]],d*.1,x-w*.01,h*.33,d*.2,pick(['#e8b830','#40d0e0','#e86040'],i),{glow:true}); k.box(w*.2,h*.11,d*.1,x,h*.2,d*.2,'#ffffff',{glow:true}); }); });
p('setb_karaoke_screen','노래방 화면','back','karaoke screen with lyrics and speakers',[3.2,2,.4],function(k,w,h,d){ k.box(w*.6,h*.55,d*.2,0,h*.66,-d*.35,'dark'); k.box(w*.55,h*.48,d*.05,0,h*.66,-d*.21,'#2a4aa0',{glow:true}); k.poly([[-w*.27,-h*.04],[-w*.12,h*.14],[0,0],[w*.12,h*.18],[w*.27,-h*.04]],d*.02,0,h*.66,-d*.17,'#5a2a7a',{glow:true,edge:false}); [0,1].forEach(function(j){ for(var i=0;i<7;i++) k.box(w*.045,h*.045,d*.02,w*(-.19+i*.06+j*.03),h*(.57-j*.08),-d*.15,(j===0&&i<3)?'#f0e040':'#ffffff',{glow:true,edge:false}); });
  k.box(w*.62,h*.28,d*.8,0,h*.14,-d*.05,'night'); k.box(w*.3,h*.07,d*.05,0,h*.18,d*.37,'metal'); k.box(w*.05,h*.025,d*.03,w*.09,h*.18,d*.41,'#40e080',{glow:true}); k.surf(0,h*.28,0,w*.28,d*.35);
  [-1,1].forEach(function(s){ k.box(w*.15,h*.55,d*.6,s*w*.42,h*.7,-d*.15,'dark'); k.cyl(w*.05,w*.05,d*.1,s*w*.42,h*.6,d*.18,'metal',{rx:PI/2}); k.cyl(w*.025,w*.025,d*.1,s*w*.42,h*.85,d*.18,'metal',{rx:PI/2}); k.box(w*.02,h*.43,d*.2,s*w*.42,h*.215,-d*.25,'metal'); }); });
p('setb_karaoke_sofa','노래방 긴 소파','floor','long glossy booth sofa along wall',[.85,.95,3.4],function(k,w,h,d){ var c=n(d/.6,3,8), cd=d/c; k.box(w*.9,h*.28,d,0,h*.14,0,'dark'); for(var i=0;i<c;i++){ var z=-d/2+cd*(i+.5); k.box(w*.98,h*.18,cd*.95,0,h*.37,z,'#7a2a5a'); k.box(w*.3,h*.52,cd*.92,-w*.34,h*.72,z,'#8a3068'); k.sphere(w*.04,-w*.17,h*.76,z,'brass',{seg:6,edge:false}); }
  [-1,1].forEach(function(s){ k.box(w,h*.6,d*.025,0,h*.3,s*d*.49,'#5a1e44'); }); });
p('setb_karaoke_sofa_r','노래방 긴 소파(오른쪽)','floor','long booth sofa facing left',[.85,.95,3.4],function(k,w,h,d){ var c=n(d/.6,3,8), cd=d/c; k.box(w*.9,h*.28,d,0,h*.14,0,'dark'); for(var i=0;i<c;i++){ var z=-d/2+cd*(i+.5); k.box(w*.98,h*.18,cd*.95,0,h*.37,z,'#7a2a5a'); k.box(w*.3,h*.52,cd*.92,w*.34,h*.72,z,'#8a3068'); k.sphere(w*.04,w*.17,h*.76,z,'brass',{seg:6,edge:false}); }
  [-1,1].forEach(function(s){ k.box(w,h*.6,d*.025,0,h*.3,s*d*.49,'#5a1e44'); }); });
p('setb_karaoke_table','노래방 탁자','floor','low table with microphones and songbook',[1.3,.7,.8],function(k,w,h,d){ var t=h*.68; k.box(w,h*.1,d,0,t-h*.05,0,'night'); G.legs(k,w*.9,t-h*.1,d*.85,w*.05,'metal'); k.surf(0,t,0,w*.45,d*.45);
  [-1,1].forEach(function(s){ k.cyl(h*.035,h*.025,w*.2,s*w*.24,t+h*.05,d*.15,'dark',{rz:PI/2,ry:s*.5}); k.sphere(h*.065,s*w*.34,t+h*.07,d*(.15-s*s*.1),'metal',{seg:8}); }); k.box(w*.24,h*.07,d*.35,0,t+h*.04,-d*.15,'#3a6ea5'); k.cyl(h*.08,h*.065,h*.27,-w*.36,t+h*.135,-d*.25,'#e8b830'); k.cyl(h*.08,h*.065,h*.27,w*.38,t+h*.135,-d*.2,'#40b0c0'); });
p('setb_disco_ball','미러볼','air','hanging mirror disco ball with sparkles',[.6,.8,.6],function(k,w,h,d){ k.cyl(w*.015,w*.015,h*.35,0,h*.86,0,'dark'); var br=Math.min(w*.32,d*.46,h*.38); k.sphere(br,0,h*.4,0,'#c8d4e0',{seg:10,edge:true}); [[-.46,.65],[.45,.5],[-.4,.15],[.38,.12],[.25,.72]].forEach(function(q,i){ k.box(w*.07,w*.07,w*.02,q[0]*w,q[1]*h,0,pick(['#f0e040','#40e0e0','#e850b0'],i),{rz:PI/4,glow:true,edge:false}); }); k.light(0,h*.3,0,.5,4); });
p('setb_music_neon','음표 네온','back','neon music notes wall decoration',[2.4,1,.08],function(k,w,h,d){ [[-.38,.12,'#e850b0'],[-.12,.34,'#40e0e0'],[.14,.1,'#f0e040'],[.38,.3,'#60e070']].forEach(function(q){ var x=q[0]*w, y=q[1]*h, u=Math.min(h,w*.45), nr=u*.13; k.sphere(nr,x,y+h*.01,0,q[2],{sy:Math.min(2,h*.1/nr),sz:d*.4/nr,glow:true}); k.box(u*.05,h*.48,d*.5,x+u*.11,y+h*.26,0,q[2],{glow:true}); k.box(u*.22,h*.07,d*.5,x+u*.17,y+h*.49,0,q[2],{glow:true,rz:u<h?0:-.35}); }); });
p('setb_dance_machine','댄스 게임기','floor','dance rhythm arcade with foot pads',[1.8,2.2,1.6],function(k,w,h,d){ k.box(w*.78,h*.72,d*.22,0,h*.36,-d*.38,'night'); k.box(w*.66,h*.32,d*.03,0,h*.52,-d*.25,'#3a2a8a',{glow:true}); E(4,function(i,t){ k.poly([[-w*.05,0],[0,h*.06],[w*.05,0],[0,-h*.012]],d*.02,t*w*.55,h*(.45+(i%2)*.08),-d*.22,pick(['#40e0e0','#e850b0','#f0e040','#60e070'],i),{glow:true,edge:false}); }); k.box(w*.86,h*.16,d*.26,0,h*.82,-d*.36,'#e84080',{glow:true}); [-1,1].forEach(function(s){ k.cyl(Math.min(w*.1,h*.09),Math.min(w*.1,h*.09),d*.28,s*w*.38,h*.9,-d*.36,'#f0e040',{rx:PI/2,glow:true});
    var x=s*w*.25; k.box(w*.47,h*.08,d*.55,x,h*.04,d*.2,'metal'); for(var a=-1;a<=1;a++) for(var b=-1;b<=1;b++){ if((a+b+2)%2===0&&!(a===0&&b===0)) continue; k.box(w*.13,h*.012,d*.15,x+a*w*.145,h*.086,d*.2+b*d*.17,(a===0&&b===0)?'dark':(a===0?'#e84080':'#4080e8'),NE); }
    k.cyl(w*.015,w*.015,h*.45,s*w*.46,h*.3,d*.45,'metal',{seg:8}); k.box(w*.04,h*.025,d*.5,s*w*.46,h*.52,d*.2,'metal'); }); });
p('setb_air_hockey','에어 하키대','floor','air hockey table with score post',[1.2,1.25,2],function(k,w,h,d){ var t=h*.62; k.box(w,h*.14,d,0,t-h*.07,0,'#c84a3a'); k.box(w*.88,h*.015,d*.92,0,t+h*.005,0,'#e8f4f8'); k.box(w*.88,h*.008,d*.012,0,t+h*.018,0,'red'); k.cyl(w*.16,w*.16,h*.006,0,t+h*.016,0,'#4080c0'); [-1,1].forEach(function(s){ k.box(w*.06,h*.04,d,s*w*.47,t+h*.02,0,'dark'); k.box(w*.88,h*.04,d*.03,0,t+h*.02,s*d*.485,'dark'); k.cyl(w*.07,w*.07,h*.05,s*w*.1,t+h*.038,s*d*.34,s>0?'#4080c0':'#c84a3a'); k.cyl(w*.025,w*.025,h*.08,s*w*.1,t+h*.09,s*d*.34,'metal'); }); G.legs(k,w*.9,t-h*.14,d*.85,w*.1,'night');
  [-1,1].forEach(function(s){ k.box(w*.04,h*.32,d*.02,s*w*.46,t+h*.16,0,'metal'); }); k.box(w,h*.15,d*.08,0,h*.925,0,'dark'); [-1,1].forEach(function(s){ k.box(w*.2,h*.08,d*.01,s*w*.24,h*.925,d*.045,'#f06030',{glow:true}); }); });
p('setb_punch_machine','펀치 기계','floor','arcade punching bag strength machine',[.9,2.3,1.1],function(k,w,h,d){ k.box(w,h*.1,d,0,h*.05,0,'night'); k.box(w*.72,h*.72,d*.36,0,h*.46,-d*.28,'#c8362a'); k.box(w*.88,h*.2,d*.42,0,h*.9,-d*.28,'#e8b830'); k.box(w*.62,h*.12,d*.03,0,h*.9,-d*.055,'dark'); E(3,function(i,t){ k.box(w*.12,h*.07,d*.02,t*w*.54,h*.9,-d*.03,'#f04030',{glow:true}); }); k.box(w*.1,h*.04,d*.32,0,h*.75,d*.02,'metal'); k.cyl(w*.02,w*.02,h*.12,0,h*.69,d*.17,'metal'); k.sphere(Math.min(w*.22,d*.3),0,h*.54,d*.17,'dark',{sy:1.3,seg:12,edge:true}); k.poly([[0,-h*.1],[w*.2,0],[w*.06,0],[w*.1,h*.1],[-w*.2,-h*.01],[-w*.05,-h*.01]],d*.02,0,h*.26,-d*.085,'#f0e040'); });

// ───── 거리·주택가
p('setb_alley_wall','골목 담장과 대문','floor','long alley brick wall with metal gates',[.4,2.1,9],function(k,w,h,d){ k.box(w*.6,h*.86,d,0,h*.43,0,'#a86a4a'); k.box(w,h*.08,d*1.0,0,h*.9,0,'#4a4e56'); for(var j=1;j<7;j++) k.box(w*.64,h*.012,d*.998,0,h*.86*j/7,0,'#d8c0a8',NE);
  [-.26,.24].forEach(function(f,i){ var z=f*d; k.box(w*.78,h*.84,d*.15,0,h*.42,z,'stone'); k.box(w*.86,h*.76,d*.125,0,h*.38,z,i?'#3a6a52':'#3a5a8a'); k.box(w*.94,h*.76,d*.006,0,h*.38,z,'dark'); [-1,1].forEach(function(s){ k.box(w,h*.04,d*.012,0,h*.42,z+s*d*.02,'brass'); }); k.box(w*.96,h*.12,d*.18,0,h*.94,z,i?'#8a3a2a':'#5a6a72'); }); });
p('setb_villa','다세대 빌라','floor','red brick multi unit house with balconies',[6,8,3],function(k,w,h,d){ k.box(w*.94,h*.9,d*.8,0,h*.45,-d*.08,'#b0644a'); k.box(w,h*.035,d*.9,0,h*.915,-d*.06,'stone'); k.cyl(Math.min(w*.1,d*.35),Math.min(w*.1,d*.35),h*.07,-w*.24,h*.965,-d*.1,'#d8a830'); k.box(w*.22,h*.07,d*.5,w*.22,h*.965,-d*.1,'#8a8e92');
  for(var j=0;j<3;j++){ var y=h*(.34+j*.21); [-1,1].forEach(function(s){ k.box(w*.3,h*.13,d*.04,s*w*.22,y+h*.02,d*.33,'night'); k.box(w*.008,h*.13,d*.05,s*w*.22,y+h*.02,d*.34,'pale',NE); k.box(w*.36,h*.015,d*.18,s*w*.22,y-h*.055,d*.39,'stone'); for(var i=0;i<5;i++) k.box(w*.008,h*.055,d*.02,s*w*.22+w*(-.16+i*.08),y-h*.025,d*.47,'dark',NE); k.box(w*.36,h*.008,d*.03,s*w*.22,y+h*.005,d*.47,'dark'); }); k.box(w*.07,h*.08,d*.03,0,y,d*.33,'night'); }
  k.box(w*.2,h*.2,d*.04,0,h*.1,d*.33,'dark'); k.box(w*.28,h*.02,d*.2,0,h*.215,d*.38,'#4a6a52'); k.box(w*.22,h*.09,d*.04,-w*.3,h*.13,d*.33,'night'); k.box(w*.22,h*.09,d*.04,w*.3,h*.13,d*.33,'night'); });
p('setb_traffic_mirror','골목 반사경','floor','round orange convex road mirror',[.9,2.8,.3],function(k,w,h,d){ k.cyl(w*.045,w*.045,h*.76,0,h*.38,0,'#e87830'); k.cyl(w*.14,w*.16,h*.02,0,h*.01,0,'dark',{sz:d/w}); var y=h-w*.5; k.cyl(w*.5,w*.5,d*.4,0,y,0,'#e87830',{rx:PI/2,seg:24}); k.cyl(w*.4,w*.4,d*.1,0,y,d*.24,'#bcd4e4',{rx:PI/2,seg:24}); k.poly([[-w*.22,-w*.12],[-w*.12,-w*.16],[w*.18,w*.18],[w*.06,w*.2]],d*.02,0,y,d*.31,'#eef8fc',NE); });
p('setb_apt_tower','고층 아파트 동','floor','high rise apartment slab with unit number',[10,18,3],function(k,w,h,d){ k.box(w*.94,h*.95,d*.75,0,h*.475,-d*.08,'#e8e0d0'); for(var j=0;j<11;j++){ var y=h*(.1+j*.075); E(4,function(i,t){ k.box(w*.15,h*.042,d*.04,t*w*.8,y,d*.31,'#6a8aa8'); }); k.box(w*.95,h*.01,d*.1,0,y-h*.03,d*.33,'#c8bca4'); }
  [-1,1].forEach(function(s){ k.box(w*.06,h*.97,d*.85,s*w*.47,h*.485,-d*.06,'#c87a5a'); }); k.box(w*.03,h*.93,d*.8,0,h*.465,-d*.03,'#c87a5a'); k.box(w*.24,h*.08,d*.03,-w*.2,h*.89,d*.4,'paper'); [0,1,2].forEach(function(i){ var x=-w*.265+i*w*.065; if(i===1){ k.torus(w*.018,w*.006,x,h*.89,d*.45,'dark'); } else k.box(w*.012,h*.05,d*.02,x,h*.89,d*.45,'dark'); });
  k.box(w*.3,h*.04,d*.9,w*.12,h*.97,-d*.05,'#8a5a4a'); k.box(w*.18,h*.015,d*.25,w*.2,h*.065,d*.36,'#4a6a8a'); k.box(w*.12,h*.055,d*.05,w*.2,h*.028,d*.33,'night'); });
p('setb_guard_booth','경비실','floor','small apartment security guard booth',[2,2.5,1.6],function(k,w,h,d){ k.box(w*.88,h*.4,d*.86,0,h*.2,0,'#d8d0bc'); k.box(w*.86,h*.4,d*.84,0,h*.6,0,'#9ac0d4'); [-1,0,1].forEach(function(s){ k.box(w*.04,h*.42,d*.04,s*w*.42,h*.6,d*.42,'pale'); }); [-1,1].forEach(function(s){ k.box(w*.05,h*.42,d*.05,s*w*.42,h*.6,-d*.41,'pale'); });
  k.box(w*.92,h*.04,d*.9,0,h*.41,0,'stone'); k.box(w,h*.08,d,0,h*.84,0,'#3a6a52'); k.box(w*.7,h*.1,d*.7,0,h*.93,0,'#2a4a3a'); k.box(w*.4,h*.1,d*.03,0,h*.27,d*.45,'paper'); for(var i=0;i<3;i++) k.box(w*.07,h*.05,d*.02,w*(-.1+i*.1),h*.27,d*.48,'dark'); });
p('setb_sign_building','간판 빼곡한 빌딩','floor','narrow building covered with shop signs',[6,10,3],function(k,w,h,d){ k.box(w*.86,h*.96,d*.75,-w*.05,h*.48,-d*.1,'#b8b4ac'); k.box(w*.9,h*.04,d*.8,-w*.05,h*.98,-d*.1,'dark'); k.box(w*.7,h*.17,d*.04,-w*.1,h*.09,d*.29,'night');
  for(var j=0;j<4;j++){ var y=h*(.31+j*.18); E(4,function(i,t){ k.box(w*.16,h*.09,d*.03,t*w*.74-w*.1,y,d*.29,'#6a8aa8'); }); k.box(w*.82,h*.055,d*.12,-w*.07,y-h*.085,d*.34,pick(['#c8362a','#2a5ab0','#e8b830','#2a8a5a'],j)); E(5,function(i,t){ k.box(w*.065,h*.028,d*.02,t*w*.58-w*.07,y-h*.085,d*.41,j===2?'dark':'#ffffff',NE); }); }
  [0,1,2].forEach(function(i){ var y=h*(.34+i*.23); k.box(w*.14,h*.2,d*.2,w*.43,y,d*.3,pick(['#8a3a9a','#e87830','#2a8a9a'],i),{glow:true}); for(var q=0;q<3;q++) k.box(w*.07,h*.04,d*.02,w*.43,y+h*(q-1)*.055,d*.41,'#ffffff',NE); }); });
p('setb_billboard_screen','대형 전광판 건물','floor','building with huge video billboard',[7,10,3],function(k,w,h,d){ k.box(w*.94,h*.96,d*.8,0,h*.48,-d*.08,'#5a6270'); k.box(w,h*.04,d*.9,0,h*.98,-d*.06,'dark'); k.box(w*.86,h*.4,d*.1,0,h*.7,d*.35,'dark'); k.box(w*.8,h*.35,d*.03,0,h*.7,d*.42,'#40a0e0',{glow:true}); k.sphere(w*.11,-w*.18,h*.72,d*.43,'#f0d0b0',{sz:.1,glow:true}); k.poly([[-w*.18,0],[w*.18,0],[w*.08,h*.08],[-w*.08,h*.08]],d*.02,-w*.18,h*.53,d*.45,'#e84080',{glow:true}); [0,1,2].forEach(function(i){ k.box(w*(.3-i*.05),h*.03,d*.02,w*.18,h*(.77-i*.07),d*.45,'#ffffff',{glow:true,edge:false}); });
  for(var j=0;j<2;j++){ var y=h*(.1+j*.25); E(5,function(i,t){ k.box(w*.14,h*(j?.1:.17),d*.04,t*w*.86,y+(j?0:-h*.01),d*.33,'night'); }); } k.box(w*.9,h*.05,d*.15,0,h*.22,d*.38,'#e8b830'); E(6,function(i,t){ k.box(w*.08,h*.025,d*.02,t*w*.72,h*.22,d*.47,'dark',NE); }); });
p('setb_stop_pole','버스 노선 표지판','floor','bus stop pole with route board',[.8,2.6,.4],function(k,w,h,d){ k.cyl(w*.04,w*.04,h*.82,0,h*.41,0,'metal'); k.cyl(w*.22,w*.26,h*.03,0,h*.015,0,'dark',{sz:d/w}); k.cyl(w*.3,w*.3,d*.2,0,h-w*.3,0,'#2a5ab0',{rx:PI/2,seg:22}); var y=h-w*.3; k.box(w*.3,w*.22,d*.05,0,y+w*.02,d*.12,'#ffffff'); k.box(w*.24,w*.07,d*.02,0,y+w*.05,d*.16,'night'); [-1,1].forEach(function(s){ k.sphere(w*.04,s*w*.09,y-w*.12,d*.12,'#ffffff',{seg:6}); });
  k.box(w,h*.28,d*.18,0,h*.56,0,'paper'); k.box(w*.94,h*.045,d*.04,0,h*.67,d*.11,'#e8b830'); for(var i=0;i<5;i++) k.box(w*.78,h*.012,d*.03,0,h*(.62-i*.04),d*.11,'dark',NE); });

if(!window.bgScenes) return;
// ───── 장면
var SB=window.bgScenes, D=SB.dsl, F=D.F, B=D.B, A=D.A, ON=D.ON, GR=D.GR, X=D.X, L=D.L, R=D.R, room=D.room, out=D.out, CAT='현대 학원물';
function S(no,n,k,rm,put,cam){ SB.add({cat:CAT, no:no, id:'s'+('00'+no).slice(-3), n:n, k:k, room:rm, put:put, cam:cam}); }
function lights(y,d){ return [A('arc_ceiling_light',-1.6,y,d),A('arc_ceiling_light',1.6,y,d)]; }

S(26,'학교 매점',['학교 매점','매점'],room(8,4.4,3.1),[
  F('setb_floor_tile',0,4),B('setb_snack_counter',0,0),ON('kit_bread',-.9),ON('shop_register',.9),B('shop_drink_fridge',-3,0),B('shop_drink_fridge',3,0),
  F('setb_snack_rack',-3.1,5.8),F('setb_snack_rack',3.1,5.8),F('shop_icecream_freezer',-2.9,4.2),F('shop_cafe_table',3,4),F('shop_basket_stack',1.9,6.8),
  B('shop_sign_board',0,2.55)].concat(lights(2.9,5)));
S(27,'학교 화장실',['학교 화장실','학교화장실','화장실 칸'],room(7,3.3,2.8),[
  F('setb_floor_tile',0,4),B('setb_toilet_stalls',-.9,0),B('arc_tile_wall',2.5,0),B('setb_urinals',2.1,0),
  F('setb_sink_side',-3.34,5.2),F('setb_mop_bucket',2.6,5),R('home_blinds',5.8,1.3),F('st_cones',1.8,3.9),
  A('arc_ceiling_light',-.8,2.6,4.6),A('arc_ceiling_light',1,2.6,5.8)]);
S(28,'학교 뒤편',['학교 뒤편','학교 뒤','학교 뒷마당','소각장'],out('dirt','sunset','city'),[
  F('setb_school_building',-7,24),F('setb_storage_shed',5,11),F('setb_desk_junk',-4.2,8),F('setb_chain_fence',9,17),F('setb_chain_fence',5,18),F('setb_chain_fence',1.4,19),
  F('st_garbage_bags',3.2,7.4),F('st_trash_cans',-6,11),F('crate',-2.8,6),F('arc_ladder',3.4,10),F('setb_mop_bucket',2.8,5),F('tree_zelkova',9,15),
  X('plant_weeds',6,-6,6,4.5,12),X('plant_leaf_scatter',3,-3,3,5,10)]);
S(29,'교내 정원',['교내 정원','학교 정원','교정','학교 화단'],out('grass','day','city'),[
  F('setb_pave_path',0,3.6),F('setb_fountain',0,13),F('setb_school_building',0,30),F('st_bench',-3,6.4),F('st_bench',3.4,8.4),F('setb_motto_stone',3,5.8),
  F('plant_planter_box',-2.6,4.6),F('plant_hedge_round',-4.6,10),F('plant_hedge_round',4.6,11),F('plant_tulips',-2.4,8.6),F('plant_tulips',2.4,10.4),
  F('nat_cherry',-7,13),F('tree_zelkova',9,18),F('tree_topiary_balls',-3.4,14),F('tree_topiary_balls',3.6,15),X('nat_flower_bed',4,-7,-3,6,12)]);
S(30,'학교 주차장',['학교 주차장','교직원 주차장','교내 주차장'],out('stone','day','city'),[
  F('setb_school_building',0,28),F('setb_parking_lines',-5,8),F('setb_parking_lines',5,8),F('setb_parking_lines',0,13.5),
  F('veh_sedan',-6,10.5),F('veh_hatchback',5.6,9),F('veh_van',6.4,14),F('veh_sedan',-2.6,15),F('veh_hatchback',2.2,15.4),
  F('setb_parking_sign',-2.8,6),F('st_cones',2.6,5.6),F('veh_bicycle',-4,6.2),F('st_streetlight',8,13),F('nat_round_tree',-12,19),F('nat_round_tree',12,19),F('plant_hedge_box',-9,17),F('plant_hedge_box',9,17)]);
S(31,'강당',['강당','대강당','전교 조회','입학식','졸업식'],room(15,7,5.6),[
  B('setb_aud_stage',0,0),F('sch_podium',-2.4,12),GR('setb_chair_row',[-3,3],[5.4,7,8.6,10.2]),F('sch_piano',5.6,12.6),F('lei_speaker',-5.8,12.4),
  L('arc_arch_window',9,1.8),R('arc_arch_window',9,1.8),L('arc_arch_window',12.4,1.8),R('arc_arch_window',12.4,1.8),
  A('arc_ceiling_light',-3,4.8,8),A('arc_ceiling_light',3,4.8,8),A('arc_ceiling_light',-3,5,12),A('arc_ceiling_light',3,5,12)]);
S(32,'자습실',['자습실','야자','자율학습','독서실'],room(9,4.6,3),[
  F('setb_study_carrel',-2.3,4.2),F('setb_study_carrel',2.3,4.2),GR('setb_study_carrel',[-3.4,-2.3,2.3,3.4],[5.9,7.4]),F('setb_study_carrel',-2.3,8.4),F('setb_study_carrel',-1.2,8.4),F('setb_study_carrel',1.2,8.4),F('setb_study_carrel',2.3,8.4),
  B('sch_whiteboard',0,0),B('home_wall_clock',0,2.25),B('sch_bulletin',-3.4,1.5),B('home_blinds',3.4,1.4),ON('prop_books_stack'),F('prop_backpack',1.6,5.2)].concat(lights(2.8,4.6),lights(2.8,7)));
S(33,'기숙사 방',['기숙사 방','기숙사방','룸메이트','기숙사'],room(6.5,3.2,2.8),[
  F('home_bunk_bed',-2,4.2),B('setb_dorm_desk',-.7,0),B('setb_dorm_desk',.75,0),R('home_blinds',5.4,1.2),B('home_wardrobe',2.5,0),B('setb_posters',-2.3,1.9),
  F('setb_rug',0,3.9),F('prop_suitcase',2.2,4.6),F('prop_boxes_moving',2.5,3.6),F('home_coffee_table',0,4),ON('off_laptop'),F('home_laundry_rack',-2.4,5.8),
  A('arc_ceiling_light',0,2.6,4.2)]);
S(34,'기숙사 복도',['기숙사 복도','기숙사복도','사감'],room(11,2.2,2.8),[
  F('setb_floor_tile',0,5),F('setb_dorm_wall',-2.7,5),F('setb_dorm_wall',2.7,5),B('home_blinds',0,1),B('home_wall_clock',0,2.4),
  F('prop_extinguisher',-1.8,8),F('home_plant_pot',1.5,9.8),F('prop_umbrella_stand',-1.4,10),F('prop_boxes_moving',1.5,7),
  A('arc_ceiling_light',0,2.6,4.5),A('arc_ceiling_light',0,2.6,7),A('arc_ceiling_light',0,2.6,9.5)]);
S(35,'등굣길',['등굣길','등교길','하굣길','하교길','등교','학교 정문','교문'],out('road','day','city'),[
  F('setb_school_building',2,38),F('setb_school_gate',1.5,15),F('setb_pave_path',-4.4,5),F('setb_pave_path',4.4,5),
  F('setb_chain_fence',-8,15.6),F('setb_chain_fence',10,15.6),GR('nat_cherry',[-7,7.4],[9,13.4]),F('nat_cherry',-8.4,19),F('nat_cherry',10,20),
  F('st_streetlight',-3.6,8),F('st_guardrail',5,7),F('veh_bicycle',-3,5.6),F('st_road_sign',3.6,6),F('st_crosswalk',0,7),X('plant_petal_drift',4,-3,3,4,11)]);
S(36,'버스 정류장',['버스 정류장','버스정류장','버스 정거장'],out('road','day','city'),[
  F('setb_pave_path',-3.6,4),F('st_bus_shelter',-3.6,8),F('setb_stop_pole',-1.6,6),F('st_bench',-4,7.4),F('veh_bus',3.2,15),
  F('st_trash_cans',-6.6,9.6),F('st_streetlight',-6,12),F('st_streetlight',7,18),F('nat_round_tree',-9,15),F('st_guardrail',7,10),
  F('setb_sign_building',-9,24),F('st_shop_building',10,26),F('st_apartment',2,40),F('prop_backpack',-2.4,5.2)]);
S(37,'버스 내부',['버스 내부','버스 안','버스안','버스 좌석'],room(8,1.55,2.45),[
  F('setb_floor_vehicle',0,3.4),F('setb_bus_side',-2,3.6),F('setb_bus_side',2,3.6),B('setb_bus_rear',0,0),
  GR('setb_bus_seat',[-1.05,1.05],[3.7,4.9,6.1]),F('setb_grab_pole',-.55,4.5),F('setb_grab_pole',.55,5.8),
  A('setb_hand_straps',-.6,1.8,5.4),A('setb_hand_straps',.6,1.8,5.4),A('arc_ceiling_light',0,2.32,4.4),A('arc_ceiling_light',0,2.32,6.6)]);
S(38,'지하철 내부',['지하철 내부','지하철 안','전동차','지하철 객실'],room(10,1.75,2.55),[
  F('setb_floor_vehicle',0,3.5),F('setb_metro_side',-2.2,3.5),F('setb_metro_side',2.2,3.5),B('setb_metro_end',0,0),
  F('setb_grab_pole',-.75,5.2),F('setb_grab_pole',.75,7.6),A('setb_hand_straps',-.75,1.85,6),A('setb_hand_straps',.75,1.85,6),
  A('arc_ceiling_light',0,2.4,4.4),A('arc_ceiling_light',0,2.4,6.6),A('arc_ceiling_light',0,2.4,8.8)]);
S(39,'편의점',['편의점'],room(8,4.4,3),[
  F('setb_floor_tile',0,4),B('shop_drink_fridge',-3.5,0),B('shop_drink_fridge',-2.05,0),B('shop_drink_fridge',-.6,0),B('setb_cvs_counter',2.5,0),B('shop_sign_board',2.5,2.4),
  F('shop_gondola',-1.8,5.8),F('shop_gondola',-2.4,4.2),F('shop_icecream_freezer',1.2,6.2),F('setb_ramen_bar',3,4.2),F('shop_basket_stack',-.4,7.2),F('setb_snack_rack',.4,6.9)
  ].concat(lights(2.8,4),lights(2.8,6.4)));
S(40,'분식집',['분식집','떡볶이','분식'],room(7,3.8,2.8),[
  F('setb_floor_tile',0,3.6),F('setb_tteok_stand',-1.7,5.2),ON('kit_food_tray',.7),B('setb_menu_strips',.9,1.55),B('kit_upper_cab',-2.4,1.9),B('shop_drink_fridge',3,0),
  F('setb_snack_table',1.5,4),ON('kit_noodle_bowl'),F('setb_snack_table',1.6,5.8),ON('kit_food_tray'),F('setb_snack_table',-2.4,3.8),ON('kit_noodle_bowl'),
  F('kit_water_dispenser',.3,6.5),B('home_wall_clock',-.8,2.3)].concat(lights(2.6,4.6)));
S(41,'카페',['카페','커피숍','커피','디저트'],room(8.5,4.8,3.3),[
  F('shop_cafe_counter',-2.2,6.8),ON('kit_coffee_machine',-.6),ON('shop_register',.5),F('shop_pastry_case',-.2,7),B('shop_menu_board',-2.2,1.9),B('setb_cafe_window',2.5,.3),
  F('setb_cafe_set',2.2,4.2),F('setb_cafe_set',2.7,6.2),F('setb_cafe_set',-2.4,4),ON('kit_cake'),F('home_plant_pot',4.2,7.4),F('home_plant_pot',-4,6),F('kit_menu_stand',1.4,7),
  A('setb_pendant',-2,2.35,6),A('setb_pendant',2.3,2.4,4.8)]);
S(42,'PC방',['PC방','피시방','피씨방','pc방'],room(9,4.8,2.9),[
  F('setb_floor_dark',0,3.5),F('setb_pc_station',-2.25,4.2),F('setb_pc_station',2.25,4.2),GR('setb_pc_station',[-3.4,-2.15,2.15,3.4],[6.2]),GR('setb_pc_station',[-3.4,-2.15,2.15,3.4],[8.3]),
  B('setb_game_banner',0,1.55),F('shop_cafe_counter',0,8.2),ON('shop_register'),B('shop_drink_fridge',-4,0),B('shop_neon_sign',3.7,1.8),A('arc_ceiling_light',0,2.7,5),A('arc_ceiling_light',0,2.7,7.4)]);
S(43,'노래방',['노래방','코인노래방','노래연습장'],room(6.5,3,2.7),[
  F('setb_floor_dark',0,3.4),B('setb_karaoke_screen',0,0),B('setb_music_neon',0,1.95),F('setb_karaoke_sofa',-3,5),F('setb_karaoke_sofa_r',3,5),
  F('setb_karaoke_table',0,3.9),ON('kit_fruit_basket'),F('lei_mic_stand',-1,5.4),F('prop_ball',1.5,5.6),A('setb_disco_ball',.8,1.9,4.6),B('shop_neon_sign',-2.3,1.8),B('setb_music_neon',2.2,1.5)]);
S(44,'오락실',['오락실','게임장','아케이드'],room(9.5,5,3.1),[
  F('setb_floor_dark',0,4),F('shop_arcade',-4.4,8.8),F('shop_arcade',-3.5,8.8),F('shop_arcade',-2.6,8.8),F('shop_claw_machine',2.6,8.6),F('shop_claw_machine',3.7,8.6),
  F('setb_dance_machine',0,8),F('shop_arcade',-3.2,6),F('shop_arcade',-3.3,4.6),F('setb_punch_machine',3.4,5.8),F('setb_air_hockey',2.2,3.8),F('kit_bar_stool',-2.2,4.4),F('kit_bar_stool',-2.1,5.8),
  B('shop_neon_sign',-2.4,2.1),B('shop_neon_sign',2.4,2.1)].concat(lights(2.9,5)));
S(45,'주택가 골목',['주택가 골목','주택가','골목길','골목'],out('stone','sunset','village'),[
  F('setb_alley_wall',-3.4,5.2),F('setb_alley_wall',3.4,5.4),F('setb_alley_wall',-3.6,14.8),F('setb_alley_wall',3.8,15.2),F('setb_villa',-7.4,22),F('setb_villa',7.4,23),F('st_house',0,34),
  F('st_power_pole',-2.5,9),F('st_power_pole',2.8,17),F('setb_traffic_mirror',2.4,11),F('st_garbage_bags',-2.3,6.4),F('veh_bicycle',2.2,6.4),
  F('st_streetlight',-2.6,16),F('plant_pot_stack',2.5,8.4),F('st_stairs_outdoor',-2.2,21)]);
S(46,'아파트 단지',['아파트 단지','아파트단지','아파트'],out('stone','day','city'),[
  F('setb_apt_tower',-16,48),F('setb_apt_tower',0,62),F('setb_apt_tower',17,50),F('setb_guard_booth',-6,13),F('setb_pave_path',0,4),
  F('lei_slide',7,18),F('lei_swing',-8,22),F('veh_sedan',8,13),F('veh_hatchback',-3.6,19),F('st_bench',3,7),F('st_streetlight',-3.6,9),F('st_trash_cans',-4,6.4),
  F('plant_hedge_box',-9,14),F('plant_hedge_box',4.6,10),F('nat_round_tree',-12,21),F('nat_round_tree',12,22),F('tree_zelkova',6,28),F('veh_bicycle',-2.8,5.4)]);
S(47,'주인공 방',['주인공 방','내 방','자취방','원룸','방 안','침실'],room(6.5,3.2,2.7),[
  F('bed',-1.9,4.4),B('home_curtain',-.5,.35),F('off_desk_pc',1,5.7),F('sch_student_chair',.7,4.9),B('home_bookcase',2.5,0),B('setb_posters',-2.2,1.4),B('home_wall_clock',1,1.9),
  F('setb_uniform_hanger',2.5,4.8),F('setb_rug',0,3.6),F('home_coffee_table',-.2,3.9),ON('off_laptop'),F('prop_backpack',1.4,4.2),F('prop_guitar',-2.8,5.8),F('home_drawers',-2.4,6),
  A('arc_ceiling_light',0,2.55,4.4)]);
S(48,'가정집 거실',['가정집 거실','거실','우리 집','가정집'],room(8,4.4,2.8),[
  B('setb_tv_wall',.4,0),B('home_curtain',-2.8,.1),B('home_wall_clock',.4,2.2),B('home_aircon',3.9,0),F('setb_rug',0,4.4),F('home_coffee_table',0,4.7),ON('kit_fruit_basket'),
  F('home_sofa_l',-2.5,4),F('home_armchair',2.4,4.6),F('home_plant_pot',2.8,7),F('home_floor_lamp',-3.6,6.2),F('home_cushion',-1,4),R('home_bookcase',6.6,0),A('arc_ceiling_light',0,2.65,4.8)]);
S(49,'공원',['공원','산책로'],out('grass','day','city'),[
  F('setb_pave_path',0,3.6),F('setb_pave_path',0,13.6),F('setb_fountain',-5,13),F('st_bench',-2.8,6.2),F('st_bench',2.9,8.6),F('st_streetlight',2.6,6.6),F('st_streetlight',-3,16),
  F('tree_zelkova',8,15),F('nat_cherry',-7.4,9.6),F('lei_swing',5,19),F('plant_cosmos',2.8,5),F('st_trash_cans',4.8,8),F('plant_shrub_round',-4.2,7),
  X(['nat_round_tree','nat_cherry','tree_ginkgo','tree_oak'],8,-15,15,20,34),X('nat_tall_grass',5,-7,-2.5,4.5,11)]);
S(50,'번화가',['번화가','시내 거리','상점가','쇼핑 거리'],out('stone','day','city'),[
  F('st_shop_building',-6.6,19),F('st_shop_building',6.6,19.5),F('setb_sign_building',-10.5,28),F('setb_billboard_screen',11,29),F('setb_sign_building',-6,40),F('st_shop_building',9,40),F('setb_billboard_screen',0,52),
  F('lei_tent_stall',-4.6,10),F('shop_vending',4.4,8),F('kit_menu_stand',-2.8,6),F('kit_menu_stand',3.2,6.4),F('st_streetlight',-3.6,12),F('st_streetlight',3.8,14),
  F('st_trash_cans',5.6,11),F('shop_flower_stand',-5,8),F('veh_scooter',-4,6.4),F('st_crosswalk',0,7),F('lei_balloons',2.6,10)]);
})();
