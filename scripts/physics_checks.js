// Arithmetic behind statements of the v2.0 text, with exact fractions. Run: node scripts/physics_checks.js
// The v2.0 page repeats the same arithmetic when it loads and compares it with the numbers in the text.
function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b];}return a||1;}
class Q{constructor(n,d=1){if(d<0){n=-n;d=-d;}const g=gcd(n,d);this.n=n/g;this.d=d/g;}
 add(o){return new Q(this.n*o.d+o.n*this.d,this.d*o.d);} sub(o){return new Q(this.n*o.d-o.n*this.d,this.d*o.d);}
 mul(o){return new Q(this.n*o.n,this.d*o.d);} div(o){return new Q(this.n*o.d,this.d*o.n);}
 toString(){return this.d===1?String(this.n):this.n+"/"+this.d;} val(){return this.n/this.d;}}
const q=(n,d=1)=>new Q(n,d);
// modern Lande formula
function g(l,s,j){const jj=j.mul(j.add(q(1))), ss=s.mul(s.add(q(1))), ll=l.mul(l.add(q(1)));return q(1).add(jj.add(ss).sub(ll).div(q(2).mul(jj)));}
function ms(j){const out=[];for(let m=j;m.val()>=-j.val()-1e-9;m=m.sub(q(1)))out.push(m);return out;}
function pattern(up,lo){ // each {l,s,j}
 const gu=g(up.l,up.s,up.j), gl=g(lo.l,lo.s,lo.j), pi=[], sg=[];
 for(const mu of ms(up.j))for(const ml of ms(lo.j)){const dm=mu.sub(ml).val();if(Math.abs(dm)>1+1e-9)continue;
  const shift=gu.mul(mu).sub(gl.mul(ml));(Math.abs(dm)<1e-9?pi:sg).push(shift);}
 const srt=a=>a.sort((x,y)=>x.val()-y.val()).map(String);
 return {gu:String(gu),gl:String(gl),pi:srt(pi),sigma:srt(sg)};}
const S12={l:q(0),s:q(1,2),j:q(1,2)}, P12={l:q(1),s:q(1,2),j:q(1,2)}, P32={l:q(1),s:q(1,2),j:q(3,2)};
console.log("g(2S1/2), g(2P1/2), g(2P3/2) =",String(g(S12.l,S12.s,S12.j)),String(g(P12.l,P12.s,P12.j)),String(g(P32.l,P32.s,P32.j)));
console.log("D1 (2P1/2 -> 2S1/2):",JSON.stringify(pattern(P12,S12)));
console.log("D2 (2P3/2 -> 2S1/2):",JSON.stringify(pattern(P32,S12)));
// Lande 1923 letters: R=s+1/2, K=l+1/2, J=j+1/2. Cosine law with core factor 2 versus Lande's altered form.
function cosine(R,K,J){return 1+(J*J+R*R-K*K)/(2*J*J);} function lande(R,K,J){return 1+(J*J-0.25+R*R-K*K)/(2*(J*J-0.25));}
for(const [name,t] of [["2S1/2",S12],["2P1/2",P12],["2P3/2",P32]]){const R=t.s.val()+.5,K=t.l.val()+.5,J=t.j.val()+.5;
 console.log(name,"R,K,J=",R,K,J," cosine law g =",cosine(R,K,J).toFixed(4)," Lande g =",lande(R,K,J).toFixed(4));}
// strong field: (ml + 2 ms), Delta ms = 0, Delta ml = 0, +-1
const shifts=new Set();for(const mlu of [-1,0,1])for(const msv of [-.5,.5]){const mll=0;shifts.add((mlu+2*msv)-(mll+2*msv));}
console.log("Paschen-Back, P -> S, shifts in units of nu_L:",[...shifts].sort((a,b)=>a-b));
// state counts
for(let k=1;k<=4;k++)console.log("k1 =",k," states 2(2k-1) =",2*(2*k-1));
for(let n=1;n<=4;n++){let t=0;for(let k=1;k<=n;k++)t+=2*(2*k-1);console.log("n =",n," sum over k =",t," 2n^2 =",2*n*n);}
// Pauli's relativistic factor for the K shell
const alpha=1/137.035999;for(const Z of [11,56,80,81]){console.log("Z =",Z," sqrt(1-a^2Z^2) =",Math.sqrt(1-(alpha*Z)**2).toFixed(4)," 1-a^2Z^2/2 =",(1-(alpha*Z)**2/2).toFixed(4));}
// hydrogen doublet and field scale
const R=109677.58, a2=alpha*alpha;console.log("R alpha^2/16 =",(R*a2/16).toFixed(4),"cm^-1");
const muB_hc=46.686447783; // m^-1 T^-1
console.log("nu_L/c per tesla =",(muB_hc/100).toFixed(4),"cm^-1; field at which it equals 0.365 cm^-1:",(0.365/(muB_hc/100)).toFixed(2),"T");
// fine structure E(n,j) to order alpha^2: -(R/n^2)[1+(a2/n^2)(n/(j+1/2)-3/4)]
const E=(n,j)=>-(R/(n*n))*(1+(a2/(n*n))*(n/(j+.5)-.75));console.log("E(2,3/2)-E(2,1/2) =",(E(2,1.5)-E(2,.5)).toFixed(4),"cm^-1");
// sodium D
const d1=589.592, d2=588.995;console.log("Na D separation from air wavelengths:",(1e7/d2-1e7/d1).toFixed(2),"cm^-1");
// years
console.log("1897 -> 1926:",1926-1897,"years; 1869 -> 1925:",1925-1869);
