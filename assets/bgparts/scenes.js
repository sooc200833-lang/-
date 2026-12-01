/* AI 없이 만드는 장면: 장면 틀 · 다시 섞기 · 낱말 인식 · 흩뿌리기.
   위치는 미터(x: 좌우, d: 카메라에서 거리, y: 바닥에서 높이)로 적고, 설계도의 box(0~1000)로 바꾼다.
   bg_maker.html 이 window.bgScenes 를 불러 쓴다. 부품 크기는 info(키) → {size, where}. */
(function(){
"use strict";
// 놓는 법
function F(k,x,d,o){ return {t:'floor',k:k,x:x,d:d,o:o}; }
function B(k,x,y,o){ return {t:'back',k:k,x:x,y:y||0,o:o}; }
function L(k,d,y){ return {t:'left',k:k,d:d,y:y||0}; }
function R(k,d,y){ return {t:'right',k:k,d:d,y:y||0}; }
function A(k,x,y,d){ return {t:'air',k:k,x:x,y:y,d:d}; }
function ON(k,dx){ return {t:'on',k:k,x:dx||0}; }                       // 바로 앞의 바닥 물건 위
function GR(k,xs,ds){ return {t:'grid',k:k,xs:xs,ds:ds}; }
function X(k,n,x0,x1,d0,d1){ return {t:'scatter',k:k,n:n,x0:x0,x1:x1,d0:d0,d1:d1}; }
function room(b,w,h){ return {indoor:true,back:b,left:-w,right:w,height:h}; }
function out(g,s,f){ return {indoor:false,ground:g,sky:s,far:f}; }

var TREES=['nat_pine','nat_round_tree','poly_tree','poly_pine','nat_willow','nat_cherry'];
var ROCKS=['poly_boulder','poly_rocks','nat_boulders'];
var GREEN=['nat_tall_grass','poly_bush','nat_flower_bed','nat_mushrooms'];

var S=[
 {id:'classroom',n:'교실',k:['교실','학교','수업','반'],room:room(9,4.6,3.3),put:[
   B('sch_blackboard',0,.8),B('home_wall_clock',2.4,2.3),F('sch_podium',-1.6,7.6),GR('sch_student_desk',[-2.2,-.75,.75,2.2],[4.2,5.6,7]),GR('sch_student_chair',[-2.2,-.75,.75,2.2],[3.8,5.2,6.6]),R('arc_sliding_door',7.6,0),L('home_blinds',7.4,1),B('sch_bulletin',3.4,1.1),A('arc_ceiling_light',-1.4,3,6),A('arc_ceiling_light',1.4,3,6)]},
 {id:'cafe',n:'카페',k:['카페','커피','디저트'],room:room(9,5,3.4),put:[
   F('shop_cafe_counter',-1.6,7.4),ON('kit_cups',.4),F('shop_pastry_case',1.4,7.6),B('shop_menu_board',-1.6,1.9),B('shop_neon_sign',2.6,2.1),F('shop_cafe_table',-2,4.4),F('shop_cafe_table',2,5.2),F('home_plant_pot',3.8,6.8),L('arc_french_window',7.4,0),A('arc_ceiling_light',0,3.1,5)]},
 {id:'room',n:'내 방',k:['내 방','침실','자취방','방 안','원룸','집'],room:room(7,3.6,2.7),put:[
   F('bed',-1.7,4.8),B('home_curtain',.5,.2),B('home_bookcase',2.4,0),F('off_desk_pc',1.4,5.6),F('home_floor_lamp',-2.9,6.2),F(['home_coffee_table','home_kotatsu'],0,3.9),ON('off_laptop',0),B('home_wall_clock',-1.6,1.7),R('home_wardrobe',6,0)]},
 {id:'living',n:'거실',k:['거실','소파'],room:room(8,4.4,2.8),put:[
   F('home_sofa_l',-1.4,6.4),F('home_armchair',1.6,5.8),F('home_coffee_table',-.8,4.8),ON('kit_fruit_basket',0),B('home_wall_clock',0,1.8),B('home_curtain',2.2,.1),F('home_plant_pot',-3.4,6.8),F('home_floor_lamp',3.4,6.4),R('home_bookcase',6.8,0)]},
 {id:'office',n:'사무실',k:['사무실','회사','직장','오피스'],room:room(10,5.2,3.2),put:[
   GR('off_desk_pc',[-2.8,0,2.8],[5,7.4]),GR('off_office_chair',[-2.8,0,2.8],[4.4,6.8]),B('off_whiteboard_notes',-2,1),B('off_binders',2.6,0),F('off_copier',4.2,8.6),F('kit_water_dispenser',-4.2,8.8),A('arc_ceiling_light',-2,3,6),A('arc_ceiling_light',2,3,6)]},
 {id:'hospital',n:'병실',k:['병원','병실','입원','의무실','양호실','보건실'],room:room(8,4.4,3),put:[
   F('off_hospital_bed',-2,5.6),F('off_hospital_bed',2,5.6),F('off_iv_stand',-.6,5.8),F('off_curtain_screen',0,7.2),F('off_monitor_vital',3.5,6),B('off_med_cabinet',-3.4,0),B('home_blinds',1.4,1),A('arc_ceiling_light',0,2.8,5)]},
 {id:'store',n:'편의점',k:['편의점','마트','가게','상점'],room:room(9,4.8,3),put:[
   B('shop_drink_fridge',-3,0),B('shop_drink_fridge',-1.4,0),B('shop_gondola',1.2,0),F('shop_gondola',-.6,6),F('shop_icecream_freezer',-3.2,5),F('shop_cafe_counter',2.8,5.2),ON('shop_register',0),F('shop_basket_stack',3.8,4),A('arc_ceiling_light',-1.5,2.8,5),A('arc_ceiling_light',1.5,2.8,5)]},
 {id:'guild',n:'판타지 길드',k:['길드','모험가','여관','주점','선술집','접수대'],room:room(9,5,3.6),put:[
   F('fan_guild_counter',0,6.6),ON('prop_candlestick',.8),B('fan_potion_shelf',-2.8,0),F('fan_notice_board',3.4,7),F('fan_weapon_barrel',-3.4,5.4),F('table',-2,4.2),ON('mug',0),F('barrel',3.2,4.6),L('cas_wall_torch',7.4,1.4),R('cas_wall_torch',7.4,1.4),A('cas_chandelier',0,2.7,5.4)]},
 {id:'dungeon',n:'던전',k:['던전','지하','감옥','동굴','폐허'],room:room(9,4.2,3.4),put:[
   B('dun_old_door',0,0),B('dun_chains',-2.4,.8),B('dun_cell_bars',2.8,0),L('cas_wall_torch',7,1.4),R('cas_wall_torch',7,1.4),F('dun_broken_pillar',-2.6,6.4),F('dun_treasure_chest',2.2,5.4),F('dun_bone_pile',-1.6,4),X('dun_rubble',2,-3,3,4.5,7.5)]},
 {id:'throne',n:'성 알현실',k:['왕','알현','왕좌','궁전','성 안','황제'],room:room(12,5.4,5),put:[
   F('cas_throne',0,10),F('cas_carpet_long',0,4.6),GR('cas_pillar',[-3.6,3.6],[6,9.4]),B('cas_banner_long',-2.4,1.4),B('cas_banner_long',2.4,1.4),F('cas_armor',-2.2,9.4),F('cas_armor',2.2,9.4),A('cas_chandelier',0,3.6,7)]},
 {id:'space',n:'우주선',k:['우주','우주선','SF','연구소','미래'],room:room(9,5,3.4),put:[
   B('sci_space_window',0,1),F('sci_console',0,7),F('sci_server_rack',-3.8,7.6),F('sci_cryo_pod',3.6,7),F('sci_holo_table',-1.6,4.8),L('sci_airlock',7.4,0),F('sci_crate_tech',3,4.4)]},
 {id:'street',n:'도시 거리',k:['거리','골목','도시','길거리','상가','도로'],room:out('road','day','city'),put:[
   F('st_shop_building',-8,19),F('st_house',8.5,18),F('st_streetlight',-4,9),F('st_power_pole',4.4,13),F('shop_vending',-4.2,7),F('st_trash_cans',4.6,8),F('veh_sedan',-1.6,15),F('st_crosswalk',0,6)]},
 {id:'park',n:'공원',k:['공원','산책','놀이터'],room:out('grass','day','city'),put:[
   F('st_bench',-2.4,6),F('st_bench',3,9),F('st_streetlight',-4,10),F('nat_flower_bed',2.4,5.4),F(['lei_swing','lei_slide','lei_seesaw'],0,12),X(['nat_round_tree','nat_cherry','poly_tree'],6,-10,10,10,24),X('nat_tall_grass',6,-5,5,4,10)]},
 {id:'field',n:'들판',k:['들판','초원','벌판','언덕','시골'],room:out('grass','day','mountain'),put:[
   X(['poly_tree','nat_round_tree'],3,-12,12,12,28),X(ROCKS,3,-6,6,6,14),X(GREEN,12,-7,7,4,16)]},
 {id:'forest',n:'숲',k:['숲','산속','산길','밀림','정글'],room:out('dirt','day','forest'),put:[
   X(TREES,10,-12,-2.6,6,28),X(TREES,10,2.6,12,6,28),X(ROCKS,4,-5,5,5,16),F(['nat_log','nat_stump'],-2.4,5.4),X(GREEN,14,-6,6,3.8,14)]},
 {id:'camp',n:'캠핑장',k:['캠핑','야영'],room:out('dirt','night','forest'),put:[
   F('nat_campfire',0,5),F('nat_tent',-2.6,7.4),F('nat_log',2.2,5.6),F('nat_tent',3.6,10),X(['nat_pine','poly_pine'],9,-12,12,11,26),X(ROCKS,3,-5,5,6,11)]},
 {id:'hanok',n:'한옥 마당',k:['한옥','마당','기와','조선','전통'],room:out('dirt','day','mountain'),put:[
   F('east_hanok',-1,13),F('east_tile_wall',-7,12),F('east_tile_wall',6.5,12),F('east_jangdok',3.6,8),F('nat_cherry',-5,9),F('east_stone_lantern',2,6.4),F('east_low_table',-1.8,5.4)]},
 {id:'beach',n:'해변',k:['해변','바다','바닷가','해수욕'],room:out('sand','day','sea'),put:[
   F('lei_parasol',-2.4,6.4),F('lei_beach_chair',-1.2,5.6),F('lei_parasol',3.6,10),F('nat_palm',-6,12),F('nat_palm',6.4,14),F('veh_boat',2.8,16),F('prop_ball',1,4.4),X('poly_rocks',2,-8,8,12,22)]},
 {id:'school_yard',n:'운동장',k:['운동장','체육','축구'],room:out('dirt','day','city'),put:[
   F('sch_goal_post',0,14),F('sch_basket_hoop',-6,13),F('st_bench',4,7),F('sch_water_taps',-4,8),F('prop_ball',.6,5),X(['nat_round_tree'],6,-14,14,18,28)]}
];

// 낱말 → 하늘·바닥·먼 풍경
var SKY=[[/눈\s*(오|내|덮|쌓|밭)|설원|겨울/,'snowing'],[/비\s*(오|내|가)|장마|빗/,'rain'],[/밤|심야|새벽|달빛/,'night'],[/노을|저녁|석양|해질/,'sunset'],[/흐린|흐림|구름 낀/,'cloudy'],[/낮|아침|맑은|화창/,'day']];
var GROUND=[[/눈\s*(오|내|덮|쌓|밭)|설원|겨울/,'snow'],[/풀밭|잔디|초원|들판/,'grass'],[/도로|차도|아스팔트/,'road'],[/흙|흙길|비포장/,'dirt'],[/모래|사막|백사장/,'sand'],[/물 위|호수 위|강 위/,'water'],[/데크|마루/,'deck'],[/돌바닥|광장|포장/,'stone']];
var FAR=[[/먼 산|산이 보|산 배경|산골/,'mountain'],[/도시|빌딩|시내/,'city'],[/마을|동네/,'village'],[/숲/,'forest'],[/바다|바닷가|해변|항구/,'sea']];
// 낱말 → 덧붙일 물건 (이름이 그대로 적힌 부품도 따로 찾는다)
var WORDS={'나무':TREES,'소나무':['nat_pine'],'벚꽃':['nat_cherry'],'바위':ROCKS,'돌':ROCKS,'덤불':['poly_bush'],'꽃':['nat_flower_bed','nat_sunflowers'],'풀':['nat_tall_grass'],'버섯':['nat_mushrooms'],'구름':['poly_cloud'],'모닥불':['nat_campfire'],'텐트':['nat_tent'],'눈사람':['nat_snowman'],'연못':['nat_pond'],'폭포':['nat_waterfall'],'벤치':['st_bench'],'가로등':['st_streetlight'],'전봇대':['st_power_pole'],'자판기':['shop_vending'],'자동차':['veh_sedan','veh_hatchback'],'버스':['veh_bus'],'자전거':['veh_bicycle'],'트럭':['veh_truck'],'우물':['fan_well'],'파라솔':['lei_parasol'],'선베드':['lei_beach_chair'],'책상':['sch_student_desk'],'의자':['sch_student_chair'],'침대':['bed'],'책장':['home_bookcase'],'우체통':['st_mailbox'],'분리수거':['st_trash_cans'],'그네':['lei_swing'],'미끄럼틀':['lei_slide'],'상자':['crate'],'보물':['dun_treasure_chest'],'횃불':['cas_wall_torch']};

function make(opt){
  var info=opt.info, W=opt.W, H=opt.H, seed=1+((opt.seed||0)*9973)%2147483000;
  var cam={horizon:400,eye:1.5,fov:70}; if(opt.cam) for(var ck in opt.cam) cam[ck]=opt.cam[ck]; var HY=cam.horizon/1000*H, E=cam.eye, Fp=(W/2)/Math.tan(cam.fov*Math.PI/360);
  function rnd(){ seed=(seed*16807)%2147483647; return seed/2147483647; }
  for(var w0=0;w0<6;w0++) rnd();
  function jit(a){ return opt.seed?(rnd()-.5)*2*a:0; }
  function pick(k){ if(!Array.isArray(k)) return k; return k[Math.floor(rnd()*k.length)]; }
  function cl(v,a,b){ return Math.max(a,Math.min(b,v)); }
  function box(x0,y0,x1,y1){ return [cl(Math.round(y0/H*1000),0,996),cl(Math.round(x0/W*1000),0,996),cl(Math.round(y1/H*1000),4,1000),cl(Math.round(x1/W*1000),4,1000)]; }
  var items=[], lastFloor=null, R0=null;
  function add(key,where,b,extra){ if(items.length>=160) return; var it={part:key,where:where,box:b,v:opt.seed?1+Math.floor(rnd()*900):0}; if(extra) for(var q in extra) it[q]=extra[q]; items.push(it); }
  function floor(key,x,d){ var inf=info(key); if(!inf) return null; var s=inf.size, w=s[0], h=s[1];
    d=Math.max(d, w*Fp/(W*.96), h>E?Fp*(h-E)/(HY*.97):0, Fp*E/(H-HY)*1.02);
    if(R0.indoor) d=Math.min(d,R0.back-.2);
    var lim=Math.max(0,(W/2)*d/Fp-w/2); x=cl(x,-lim,lim);
    var u=W/2+Fp*x/d, half=Fp*w/d/2; add(key,'floor',box(u-half,HY+Fp*(E-h)/d,u+half,HY+Fp*E/d)); return {x:x,d:d,h:h,w:w}; }
  function one(e){ var key=pick(e.k), inf=info(key); if(!inf) return; var s=inf.size, w=s[0], h=s[1], d, u, half, y;
    if(e.t==='floor'){ var f=floor(key,e.x+jit(.45),e.d+jit(.5)); if(f) lastFloor=f; }
    else if(e.t==='on'){ if(!lastFloor) return; d=lastFloor.d+.15; u=W/2+Fp*(lastFloor.x+e.x*(opt.seed?rnd()*2-1:1))/d; half=Fp*w/d/2; y=lastFloor.h; add(key,'surface',box(u-half,HY+Fp*(E-y-h)/d,u+half,HY+Fp*(E-y)/d)); }
    else if(e.t==='back'){ d=R0.back-.12; var x=e.x+jit(.3), lim=Math.max(0,Math.min(-R0.left,(W/2)*d/Fp)-w/2); x=cl(x,-lim,lim); u=W/2+Fp*x/d; half=Fp*w/d/2; add(key,'back',box(u-half,HY+Fp*(E-e.y-h)/d,u+half,HY+Fp*(E-e.y)/d)); }
    else if(e.t==='left'||e.t==='right'){ var wx=R0[e.t], near=Math.abs(wx)*Fp/(W/2)*1.02; d=cl(e.d+jit(.3),near+w/2,R0.back-w/2); if(d<near) d=near; var d1=Math.max(near,d-w/2), d2=Math.max(d1+.2,Math.min(R0.back-.05,d+w/2)), u1=W/2+Fp*wx/d1, u2=W/2+Fp*wx/d2; add(key,e.t,box(Math.min(u1,u2),HY+Fp*(E-e.y-h)/d,Math.max(u1,u2),HY+Fp*(E-e.y)/d)); }
    else { d=e.d+jit(.4); u=W/2+Fp*(e.x+jit(.4))/d; half=Fp*w/d/2; y=Math.min(e.y,E+(HY*.97)*d/Fp-h); add(key,'air',box(u-half,HY+Fp*(E-y-h)/d,u+half,HY+Fp*(E-y)/d),{depth:Math.round(d*100)/100}); }
  }
  function put(e){
    if(e.t==='grid') e.ds.forEach(function(d){ e.xs.forEach(function(x){ one({t:'floor',k:e.k,x:x,d:d}); }); });
    else if(e.t==='scatter'){ for(var i=0;i<e.n;i++){ var d=e.d0+(e.d1-e.d0)*(i+rnd())/e.n; var f=floor(pick(e.k),e.x0+(e.x1-e.x0)*rnd(),d); if(f) lastFloor=f; } }
    else one(e);
  }
  return {cam:cam, put:put, items:items, setRoom:function(r){ R0=r; }, rnd:rnd};
}
function copy(o){ return JSON.parse(JSON.stringify(o)); }
var BASE={indoor:true,back:9,left:-5,right:5,height:3.3,ground:'stone',sky:'day',far:'none'};
function build(id,opt){ var sc=S.filter(function(s){ return s.id===id; })[0]; if(!sc) return null;
  opt.cam=sc.cam; var m=make(opt), r=copy(BASE), q; for(q in sc.room) r[q]=sc.room[q]; if(opt.over) for(q in opt.over) r[q]=opt.over[q];
  m.setRoom(r); sc.put.forEach(m.put); return {camera:m.cam, room:r, items:m.items}; }
// 설명 → 장면 + 날씨 + 물건. 알아들은 낱말 목록도 함께 돌려준다
function fromText(text,opt){
  var t=String(text||''), got=[], best=null, bs=0;
  S.forEach(function(s){ var score=0; s.k.forEach(function(k){ if(t.indexOf(k)>-1) score+=k.length+1; }); if(score&&s.no) score+=.5; if(score>bs){ bs=score; best=s; } });
  var over={};
  [['sky',SKY],['ground',GROUND],['far',FAR]].forEach(function(p){ for(var i=0;i<p[1].length;i++){ var m=t.match(p[1][i][0]); if(m){ over[p[0]]=p[1][i][1]; got.push(m[0].trim()); break; } } });
  var outdoorWord=/야외|밖|바깥/.test(t)||over.ground||over.far||over.sky;
  // 덧붙일 물건: 부품 이름(긴 것부터) → 낱말표
  var rest=t, wants=[];
  function count(after){ var m=after.match(/^\s*(\d{1,2})\s*(개|그루|채|대|명|마리|송이|)/); return m?Math.max(1,Math.min(30,+m[1])):0; }
  function take(word,keys){ var i=rest.indexOf(word); if(i<0) return; wants.push({k:keys,n:count(rest.slice(i+word.length)),w:word}); rest=rest.slice(0,i)+' '+rest.slice(i+word.length); }
  (opt.names||[]).forEach(function(p){ if(p[0].length>=2) take(p[0],[p[1]]); });
  Object.keys(WORDS).sort(function(a,b){ return b.length-a.length; }).forEach(function(w){ if(w.length>1||/(^|\s)(돌|꽃|풀)/.test(rest)) take(w,WORDS[w]); });
  if(!best){ if(outdoorWord) best=S.filter(function(s){ return s.id==='field'; })[0]; else if(wants.length) best={id:'',room:{indoor:true},put:[]}; else return null; }
  else got.unshift(best.n);
  opt.cam=best.cam; var m=make(opt), r=copy(BASE), q; for(q in best.room) r[q]=best.room[q];
  for(q in over) if(!r.indoor||q==='sky') r[q]=over[q];
  m.setRoom(r); best.put.forEach(m.put);
  var have={}; m.items.forEach(function(it){ have[it.part]=(have[it.part]||0)+1; });
  wants.forEach(function(w,i){ var there=w.k.some(function(k){ return have[k]; }); if(there&&!w.n) { got.push(w.w); return; }
    var n=w.n||1; for(var j=0;j<n;j++){ var key=w.k[Math.floor(m.rnd()*w.k.length)], inf=opt.info(key); if(!inf) continue;
      if(inf.where==='air') m.put({t:'air',k:key,x:(m.rnd()-.5)*6,y:2.4,d:6+m.rnd()*4});
      else if(r.indoor&&(inf.where==='back'||inf.where==='left')) m.put({t:'back',k:key,x:(m.rnd()-.5)*6,y:inf.size[1]<1?1.1:0});
      else m.put({t:'floor',k:key,x:n>1?(m.rnd()-.5)*10:(i%2?1:-1)*(.4+i*.35),d:4.6+(n>1?m.rnd()*10:i*.5)}); }
    got.push(w.w+(w.n?' '+w.n:'')); });
  return {plan:{camera:m.cam, room:r, items:m.items}, got:got.filter(function(g,i){ return got.indexOf(g)===i; })};
}
// 지금 설계도에 여러 개 흩뿌리기
function scatter(keys,n,opt){ var m=make(opt); m.setRoom(opt.room); var half=opt.room.indoor?Math.min(-opt.room.left,opt.room.right):10; m.put(X(keys,n,-half,half,4,opt.room.indoor?opt.room.back-.4:24)); return m.items; }
var LIST=S.map(function(s){ return {id:s.id,n:s.n,cat:''}; });
window.bgScenes={list:LIST, all:S, dsl:{F:F,B:B,L:L,R:R,A:A,ON:ON,GR:GR,X:X,room:room,out:out},
  add:function(s){ S.push(s); LIST.push({id:s.id,n:s.n,cat:s.cat,no:s.no}); }, setCats:function(m){ LIST.forEach(function(x){ if(m[x.id]) x.cat=m[x.id]; }); }, build:build, fromText:fromText, scatter:scatter, groups:{'나무':TREES,'바위':ROCKS,'풀·꽃·덤불':GREEN}};
})();
