export function obiettivi(saved, fine=null, oggi=new Date()){
  const day=Math.floor(Date.UTC(oggi.getFullYear(),oggi.getMonth(),oggi.getDate())/86400000);
  const week=Math.floor((day+3)/7);
  const numero=x=>Number.isSafeInteger(x)&&x>=0?Math.min(x,1e7):0;
  const r={day,week,oggi:saved?.day===day?numero(saved.oggi):0,
    settimana:saved?.week===week?numero(saved.settimana):0,
    premi:numero(saved?.premi),id:saved?.id};
  if(fine?.id&&fine.id!==r.id){
    r.id=fine.id;
    if(++r.oggi===3)r.premi+=50;
    const prima=r.settimana;
    r.settimana+=numero(fine.ko);
    if(prima<15&&r.settimana>=15)r.premi+=150;
  }
  return r;
}
export function profilo(c,s){
  const xp=c.partite*20+c.vinte*30+c.ko*5+10*c.parate+s.premi;
  const lv=1+Math.floor(xp/250);
  return {xp,lv,titolo:lv>=20?'Preside':lv>=10?'Capoclasse':lv>=4?'Veterano':'Matricola'};
}
