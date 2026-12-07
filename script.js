function buatFungsi(input) {
let s=input.trim().toLowerCase();
if(!s||s.length>200) throw Error('Masukkan persamaan maksimal 200 karakter.');
s=s.replace(/−/g,'-').replace(/×/g,'*').replace(/÷/g,'/').replace(/²/g,'^2').replace(/³/g,'^3');
s=s.replace(/^f\s*\(\s*x\s*\)\s*=\s*/,'').replace(/\s*=\s*0\s*$/,'');
const bagian=s.match(/\s+|(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|x|[+\-*/^()]/g)||[];
if(bagian.join('')!==s) throw Error('Persamaan tidak valid. Masukkan fungsi x, dengan atau tanpa = 0.');
const angka=v=>v!==undefined&&/^(?:\d|\.\d)/.test(v);
const t=[];
for(const v of bagian.filter(v=>!/^\s+$/.test(v))){
const a=t[t.length-1];
if((angka(a)&&(v==='x'||v==='('))||((a==='x'||a===')')&&v==='(')||(a===')'&&v==='x'))t.push('*');
t.push(v);
}
let i=0;
function ambil(v){if(t[i]===v){i++;return true;}return false;}
function aman(y){if(!Number.isFinite(y))throw Error('Operasi tidak terdefinisi atau melampaui batas angka (misalnya pembagian dengan nol).');return y;}
function dasar(){if(ambil('(')){const a=tambah();if(!ambil(')'))throw Error('Tanda kurung belum lengkap.');return a;}if(ambil('x'))return x=>x;const v=t[i++];if(angka(v)&&Number.isFinite(Number(v)))return ()=>Number(v);throw Error('Persamaan tidak valid. Periksa angka dan operator.');}
function pangkat(){const a=dasar();if(ambil('^')){const b=unary();return x=>aman(a(x)**b(x));}return a;}
function unary(){if(ambil('-')){const a=unary();return x=>-a(x);}if(ambil('+'))return unary();return pangkat();}
function kali(){let a=unary();while(t[i]==='*'||t[i]==='/'){const op=t[i++],b=unary(),c=a;a=op==='*'?x=>aman(c(x)*b(x)):x=>aman(c(x)/b(x));}return a;}
function tambah(){let a=kali();while(t[i]==='+'||t[i]==='-'){const op=t[i++],b=kali(),c=a;a=op==='+'?x=>aman(c(x)+b(x)):x=>aman(c(x)-b(x));}return a;}
const f=tambah();if(i!==t.length)throw Error('Persamaan tidak valid. Periksa angka, operator, dan tanda kurung.');
return x=>aman(f(x));
}
function regulaFalsi(f,a,b,jumlah,toleransi=null){
const rows=[];
const done=(status,message,x)=>({status,message,x,rows,jumlah});
if(![a,b,jumlah].every(Number.isFinite)||!Number.isInteger(jumlah)||jumlah<1||jumlah>1000)throw Error('Nilai awal harus berupa angka dan jumlah iterasi harus bilangan bulat 1–1000.');
if(toleransi!==null&&(!Number.isFinite(toleransi)||toleransi<=0))throw Error('Masukkan toleransi berupa angka yang lebih besar dari nol.');
if(a===b)throw Error('Batas a dan b harus berbeda.');
let fa=f(a),fb=f(b);
if(fa===0)return done('warning','Akar tepat berada pada batas a sehingga iterasi tidak diperlukan.',a);
if(fb===0)return done('warning','Akar tepat berada pada batas b sehingga iterasi tidak diperlukan.',b);
if(Math.sign(fa)===Math.sign(fb))throw Error('Interval [a, b] tidak mengurung akar: f(a) dan f(b) harus berbeda tanda.');
let c=null;
for(let n=1;n<=jumlah;n++){
const d=fb-fa;
if(!Number.isFinite(d)||d===0)return done('warning','Iterasi dihentikan: penyebut nol atau melampaui batas angka.',c);
const sebelumnya=c;
c=b-(fb*(b-a))/d;
if(!Number.isFinite(c))return done('warning','Iterasi dihentikan: hasil perhitungan melampaui batas angka.',sebelumnya);
const fc=f(c);
const selisih=sebelumnya===null?null:Math.abs(c-sebelumnya);
rows.push([n,a,b,fa,fb,c,fc,selisih]);
if(fc===0)return done('warning','Akar tepat diperoleh pada iterasi ke-'+n+', iterasi berikutnya dihentikan.',c);
if(toleransi!==null){
    if(c===a||c===b||selisih===0){
        return done('warning','Iterasi berhenti karena batas presisi angka tercapai dan nilai c tidak bisa diperbarui.',c);
    }
    if(selisih!==null&&selisih<=toleransi){
        return done('success','Berhenti pada iterasi ke-'+n+' karena toleransi tercapai.',c);
    }
}
if(Math.sign(fa)!==Math.sign(fc)){b=c;fb=fc;}else{a=c;fa=fc;}
}
if(toleransi!==null)return done('warning','Batas iterasi tercapai, toleransi belum terpenuhi.',c);
return done('success','Perhitungan selesai sesuai jumlah iterasi yang ditentukan.',c);
}
function init(){
const $=id=>document.getElementById(id),form=$('form'),pesan=$('pesan'),hasil=$('hasil'),tabel=$('tabel'),ringkasan=$('ringkasan');
const mode=$('mode');
const fmt=v=>v===null?'—':v===0?'0.000000':Math.abs(v)<1e-6||Math.abs(v)>=1e8?v.toExponential(6):v.toFixed(6);
const fmtPresisi=v=>v===null?'—':Number(v.toPrecision(16)).toString();
function clear(){
    pesan.textContent='';
    pesan.className='';
    hasil.hidden=true;
    tabel.replaceChildren();
    ringkasan.replaceChildren();
    $('grafikFungsi').replaceChildren();
    $('grafikIterasi').replaceChildren();
}
function tampilkanParameter(modeToleransi){
    $('parameterTetap').hidden=modeToleransi;
    $('parameterToleransi').hidden=!modeToleransi;
}
mode.addEventListener('change',()=>{
    tampilkanParameter(mode.value==='toleransi');
    clear();
});
form.addEventListener('reset',()=>{
    tampilkanParameter(false);
    clear();
});
tampilkanParameter(mode.value==='toleransi');
form.addEventListener('submit',event=>{
event.preventDefault();clear();
try{
const val=id=>{const v=$(id).value.trim();if(!v||!Number.isFinite(Number(v)))throw Error('Lengkapi semua nilai numerik dengan benar.');return Number(v);};
const modeToleransi=mode.value==='toleransi';
let toleransi=null;
if(modeToleransi){
    const input=$('toleransi').value.trim().replace(',','.');
    if(!/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(input)){
        throw Error('Masukkan toleransi berupa angka positif, misalnya 0,001.');
    }
    toleransi=Number(input);
}
const f=buatFungsi($('fungsi').value);
const a=val('a'), b=val('b');
const r=regulaFalsi(f,a,b,val(modeToleransi?'maks':'jumlah'),toleransi);
pesan.className=r.status;
pesan.textContent=r.message;
const formatNilai=modeToleransi?fmtPresisi:fmt;
const items=[['Jumlah iterasi',r.rows.length===r.jumlah?r.rows.length+' kali':r.rows.length+' dari '+r.jumlah+' iterasi'],['Hasil pendekatan terakhir',formatNilai(r.x)]];
if(modeToleransi){
    const selisihTerakhir=r.rows.at(-1)?.[7]??null;
    items.push(['Toleransi',fmtPresisi(toleransi)],['Selisih c terakhir',fmtPresisi(selisihTerakhir)]);
}
for(const [label,value] of items){const p=document.createElement('div'),b=document.createElement('strong');b.textContent=label+': ';p.append(b,document.createTextNode(value));ringkasan.append(p);}
for(const row of r.rows){
    const tr=document.createElement('tr');
    row.forEach((v,i)=>{
        const td=document.createElement('td');
        td.textContent=i===0?String(v):i===7?fmtPresisi(v):formatNilai(v);
        tr.append(td);
    });
    tabel.append(tr);
}
if(!r.rows.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=8;td.textContent='Tidak ada iterasi yang dilakukan.';tr.append(td);tabel.append(tr);}
tampilkanGrafik($('grafikFungsi'),$('grafikIterasi'),f,a,b,r);
hasil.hidden=false;
}catch(err){pesan.className='warning';pesan.textContent=err.message;}
});
}
init();
