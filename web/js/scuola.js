// Coordinate di progetto 1600 × 900. Le coppie laterali sono speculari.
import { CLOSED } from './arenas.js';
const p=(x,y,w)=>({x,y,w});
const coppia=(x,y,w)=>[p(x,y,w),p(1600-x-w,y,w)];
const fila=(...xs)=>xs.map((x,i)=>({x,y:780,k:i%2?'libri':'banco'}));
function sala(id,name,tinta,plats,ripari=[],aperta=false){
  const pavimento=aperta?{x:120,y:780,w:1360,h:300}:{x:-200,y:780,w:2000,h:300};
  const pareti=[-200,1564].map(x=>({x,y:-6000,w:236,h:7000}));
  return {idScuola:id,name,tinta,theme:'quadretti',spikes:[],inkY:null,plats,ripari,
    solids:aperta?[pavimento]:[pavimento,...pareti],...(!aperta&&{closed:CLOSED}),
    spawns:[[210,773],[1390,773],[600,773],[1000,773],...plats.slice(0,4).map(q=>[q.x+q.w/2,q.y-6])]};
}
export const SCUOLA={
 aula:sala('aula','Aula magna','#366b61',[...coppia(260,598,255),...coppia(105,414,240),p(606,445,388)],fila(380,745,1150)),
 palestra:sala('palestra','Palestra elastica','#d57935',[...coppia(80,605,240),...coppia(365,449,235),p(690,310,220)]),
 laboratorio:sala('laboratorio','Laboratorio','#137e8d',[...coppia(390,617,197),...coppia(120,446,220),p(683,470,234)],fila(315,1200)),
 mensa:sala('mensa','Mensa','#cc5140',[...coppia(113,587,410),...coppia(334,395,267),p(644,615,312)],fila(740)),
 biblioteca:sala('biblioteca','Biblioteca','#936237',[...coppia(90,610,231),...coppia(313,450,190),...coppia(523,310,175),p(669,594,262)],fila(331,473,740,1067,1209)),
 bagno:sala('bagno','Bagno','#3780b9',[...coppia(289,629,203),...coppia(130,467,232),...coppia(445,315,198),p(656,492,288)]),
 bus:sala('bus','Scuolabus','#c79216',[...coppia(105,609,187),...coppia(523,610,173),p(698,421,204)],fila(367,1150)),
 vento:sala('vento','Sul tetto','#596b9c',[...coppia(65,612,278),...coppia(306,432,232),p(683,574,234)],[],true),
 corridoio:sala('corridoio','Corridoio','#706294',[...coppia(90,580,207),...coppia(459,580,240),p(658,389,284)]),
 quaderno:sala('quaderno','Quaderno','#4268b6',[p(173,608,240),p(429,458,263),p(771,592,258),p(1115,431,302),p(754,301,238)],[],true)
};

// Disegnato una sola volta nella superficie statica dell'arena.
export function fondale(c,a){
  const id=a.idScuola;if(!id)return;
  c.save();c.scale(a.size||1,a.size||1);
  const ink=a.tinta;
  c.strokeStyle=ink;c.lineWidth=5;c.lineJoin='round';
  function rect(x,y,w,h,col='#fffdf4',r=6){
    c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();c.stroke();
  }
  function line(...v){c.beginPath();c.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.stroke();}
  function circle(x,y,r){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();}
  c.fillStyle=ink+'10';c.fillRect(0,0,1600,900);
  c.globalAlpha=.36;
  if(id==='aula'){
    rect(420,215,760,325,ink);c.strokeStyle='#fff';circle(650,368,93);line(557,368,743,368,650,275,650,461);
    c.font='64px "Patrick Hand", cursive';c.fillStyle='white';c.fillText('a² + b² = c²',826,388);
    rect(954,514,81,12);rect(1060,514,50,12);
  }else if(id==='palestra'){
    for(const x of [126,1200]){
      rect(x,248,274,173);rect(x+75,307,124,96,'#ffd697');
      line(x+70,390,x+205,390,x+179,485,x+96,485,x+70,390);
      for(let j=0;j<4;j++)line(x+85+j*32,390,x+156-j*18,485);
    }
    circle(800,537,194);circle(800,537,130);line(800,230,800,780);
  }else if(id==='laboratorio'){
    for(let i=0;i<5;i++){
      const x=180+i*300,y=385+(i%2)*125;
      rect(x-48,y-78,96,23);line(x-35,y-55,x-35,y,x-106,y+143,x+106,y+143,x+35,y,x+35,y-55);
      c.fillStyle=i%2?'#67c6b6':'#ecc951';c.beginPath();c.moveTo(x-72,y+78);c.lineTo(x+72,y+78);c.lineTo(x+99,y+138);c.lineTo(x-99,y+138);c.fill();
      circle(x+20,y-123,15);circle(x-25,y-158,9);
    }
  }else if(id==='mensa'){
    for(let i=0;i<12;i++){
      const x=80+120*i;rect(x,215,120,58,i%2?'#ff8e72':'#fff7dd',18);
    }
    for(const x of [256,800,1344]){
      circle(x,448,118);circle(x,448,91);line(x-145,533,x-145,350,x-145,407,x-166,407,x-166,350);
      line(x+154,533,x+154,350,x+128,428,x+154,428);
    }
  }else if(id==='biblioteca'){
    for(const x of [94,602,1110]){
      rect(x,213,396,561,'#ffe9c3');
      for(let j=0;j<4;j++)for(let k=0;k<8;k++){
        const h=65+((j*7+k*17)%61), y=348+j*137;
        rect(x+15+k*46,y-h,42,h,['#9cc7c7','#fcd692','#e19b8a'][(j+k)%3]);line(x+21+k*46,y-20,x+48+k*46,y-20);
      }
    }
  }else if(id==='bagno'){
    for(let x=50;x<1550;x+=100)for(let y=230;y<780;y+=100)rect(x,y,100,100,(x+y)%200?'#c3edf3':'#effaff',0);
    for(const x of [362,1062]){rect(x,252,174,272,'#e6faff',69);line(x+32,427,x+128,302);rect(x-42,539,260,55);rect(x+57,594,60,182);}
  }else if(id==='bus'){
    rect(32,185,1536,580,'#ffcc42',35);
    for(let x=64;x<1500;x+=248){rect(x,213,232,264,'#d7f0ff',21);line(x,300,x+232,300);rect(x+30,421,160,230,'#887450',30);}
    line(55,675,1545,675);line(55,703,1545,703);
  }else if(id==='vento'){
    for(let i=0;i<14;i++){
      const y=380+(i*79)%285,x=i*119;rect(x,y,116,900-y,'#c9d6eb',1);
      for(let n=0;n<6;n++)rect(x+16+(n%2)*50,y+30+Math.floor(n/2)*58,32,31);
    }
    circle(1195,260,81);line(310,542,310,217,481,258,310,297);
  }else if(id==='corridoio'){
    for(let i=0;i<10;i++){
      const x=64+148*i;rect(x,219,140,551,i%2?'#d7cbec':'#ede7f3');
      for(let j=0;j<4;j++)line(x+35,267+j*16,x+105,267+j*16);
      rect(x+97,449,20,60);
    }
  }else{
    c.translate(160,318);c.rotate(-.08);
    for(let j=0;j<6;j++)line(0,j*65,1250,j*65);
    c.font='86px "Patrick Hand", cursive';c.fillStyle=ink;c.fillText('A   B   C    D   E   F   G',100,123);
    line(820,249,1212,160,1100,305,1039,251,820,249,1212,160,1039,251);
  }
  c.restore();
}
