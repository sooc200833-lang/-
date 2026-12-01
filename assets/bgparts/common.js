/* 3D 배경 부품 공통 도구 — bg_maker.html 에서 다른 부품 파일보다 먼저 불러온다.
   부품 좌표: 바닥 가운데가 원점, x 좌우, y 위, z 앞(+). 모든 치수는 w,h,d 에서 계산한다. */
(function(){
"use strict";
var H=window.BGH={};
var PI=Math.PI; H.PI=PI;
function n(v,a,b){ return Math.max(a,Math.min(b,Math.round(v))); } H.n=n;
// P('분류') 로 묶음을 만들고 p(키,이름,위치,설명,[w,h,d],그리기) 로 하나씩 더한다
H.pack=function(cat){ return function(key,name,where,desc,size,build){ var o={}; o[key]={n:name,where:where,desc:desc,size:size,build:build}; window.bgParts.add(cat,o); }; };
H.each=function(count,f){ for(var i=0;i<count;i++) f(i,(i+.5)/count-.5); };
// 네 다리
H.legs=function(k,w,h,d,t,c){ [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ k.box(t,h,t,q[0]*(w/2-t/2),h/2,q[1]*(d/2-t/2),c); }); };
// 네모 탁자
H.table=function(k,w,h,d,top,leg){ var t=h*.09; k.box(w,t,d,0,h-t/2,0,top); H.legs(k,w*.94,h-t,d*.9,Math.min(w,d,h)*.09,leg||top); k.surf(0,h,0,w/2,d/2); };
// 둥근 탁자
H.round=function(k,w,h,d,top,leg){ var t=h*.07; k.cyl(w/2,w/2,t,0,h-t/2,0,top,{sz:d/w,seg:28}); k.cyl(w*.06,w*.08,h-t,0,(h-t)/2,0,leg||top); k.cyl(w*.26,w*.3,h*.05,0,h*.025,0,leg||top,{sz:d/w}); k.surf(0,h,0,w*.4,d*.4); };
// 의자: back=등받이 있음
H.chair=function(k,w,h,d,seat,leg,back){ var sh=back?h*.5:h*.94, t=h*.06; k.box(w,t,d,0,sh,0,seat); H.legs(k,w*.94,sh-t/2,d*.92,w*.09,leg||seat); if(back){ k.box(w*.09,h-sh,d*.08,-w*.42,(h+sh)/2,-d*.45,leg||seat); k.box(w*.09,h-sh,d*.08,w*.42,(h+sh)/2,-d*.45,leg||seat); k.box(w*.94,(h-sh)*.4,d*.07,0,h-(h-sh)*.22,-d*.45,seat); } };
// 문·서랍이 달린 장: cols×rows 칸
H.cab=function(k,w,h,d,body,face,cols,rows,knob){ k.box(w,h,d*.92,0,h/2,-d*.04,body); var cw=w/cols, rh=h/rows;
  for(var i=0;i<cols;i++) for(var j=0;j<rows;j++){ var x=-w/2+cw*(i+.5), y=rh*(j+.5); k.box(cw*.9,rh*.88,d*.05,x,y,d*.44,face); k.box(Math.min(cw*.22,.2),Math.min(rh*.08,.04),d*.04,x,y+(rows>1?rh*.15:0),d*.48,knob||'metal'); } k.surf(0,h,0,w/2,d/2); };
// 열린 선반. kind: 'books' 'jars' 'boxes' 'goods' 또는 없음
H.shelf=function(k,w,h,d,c,levels,kind){ var t=Math.min(h*.03,.05); k.box(w,h,d*.08,0,h/2,-d*.46,c); [-1,1].forEach(function(s){ k.box(t,h,d,s*(w/2-t/2),h/2,0,c); });
  for(var i=0;i<=levels;i++){ var y=t/2+(h-t)*i/levels; k.box(w-t*2,t,d,0,y,0,c); if(i<levels){ k.surf(0,y+t/2,0,w/2-t,d/2); if(kind) H.row(k,-w/2+t,w/2-t,y+t/2,(h-t)/levels-t,d,kind); } } };
H.row=function(k,x0,x1,y,room,d,kind){ var W=x1-x0, cols=['red','green','paper','woodL','pale','#3a5a8a','metal'], count=n(W/(kind==='books'?.11:.22),2,kind==='books'?8:6), cw=W/count;
  H.each(count,function(i){ var x=x0+cw*(i+.5), c=cols[Math.floor(k.rand()*cols.length)], hh=room*(.55+k.rand()*.35);
    if(kind==='books') k.box(cw*.82,hh,d*.7,x,y+hh/2,d*.05,c);
    else if(kind==='jars'){ var r=Math.min(cw*.36,d*.35); k.cyl(r,r,hh*.8,x,y+hh*.4,0,c); k.cyl(r*.6,r*.6,hh*.12,x,y+hh*.86,0,'metal'); }
    else if(kind==='boxes') k.box(cw*.82,hh*.75,d*.75,x,y+hh*.375,0,c);
    else { if(i%2) k.cyl(cw*.28,cw*.32,hh,x,y+hh/2,0,c); else k.box(cw*.7,hh*.7,d*.5,x,y+hh*.35,0,c); } }); };
// 창: 틀과 살 nx×ny
H.win=function(k,w,h,d,frame,glass,nx,ny){ var t=Math.min(w,h)*.06; k.box(w-t,h-t,d*.3,0,h/2,-d*.2,glass||'night');
  for(var i=0;i<=nx;i++) k.box(i===0||i===nx?t:t*.55,h,d*.6,(w-t)*(i/nx-.5),h/2,d*.1,frame);
  for(var j=0;j<=ny;j++) k.box(w,j===0||j===ny?t:t*.55,d*.7,0,t/2+(h-t)*j/ny,d*.12,frame); };
// 박공 지붕(앞에서 본 삼각형)
H.gable=function(k,w,h,d,y,c,x,z){ k.poly([[-w/2,0],[w/2,0],[0,h]],d,x||0,y,z||0,c); };
// 옆에서 본 바퀴(좌우로 굴러가는 차)
H.wheel=function(k,x,y,z,r,t){ k.cyl(r,r,t,x,y,z,'dark',{rx:PI/2,seg:20}); k.cyl(r*.45,r*.45,t*1.12,x,y,z,'metal',{rx:PI/2,seg:12}); };
// 막대: (x1,y1)-(x2,y2) 를 잇는다
H.bar=function(k,x1,y1,x2,y2,t,z,c){ var dx=x2-x1, dy=y2-y1; k.box(Math.sqrt(dx*dx+dy*dy),t,t,(x1+x2)/2,(y1+y2)/2,z||0,c,{rz:Math.atan2(dy,dx)}); };
// 잎 뭉치
H.leaf=function(k,x,y,z,r,c,sy){ k.sphere(r,x,y,z,c||'green',{sy:sy||1,seg:8}); };
// 둥근 항아리 모양
H.pot=function(k,x,y,r,h,c){ k.cyl(r*.7,r*.55,h*.3,x,y+h*.15,0,c); k.cyl(r,r*.7,h*.35,x,y+h*.47,0,c); k.cyl(r*.55,r,h*.25,x,y+h*.76,0,c); k.cyl(r*.65,r*.55,h*.12,x,y+h*.94,0,c); };
})();
