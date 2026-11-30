'use strict';
const $ = id => document.getElementById(id);
const gates = {AND:(a,b)=>a&b, OR:(a,b)=>a|b, XOR:(a,b)=>a^b, NOT:a=>1-a, NAND:(a,b)=>1-(a&b), NOR:(a,b)=>1-(a|b)};
let parts=[], target=null, next=1, source=null, practice=false, answers={}, checked=false;
const inputNames = Array.from("ABCDEFGH");
const pageSize = 16;
let page = 0;
let focusedGate = null;
const inputs=()=>parts.filter(p=>p.type==='Вход');
const find=id=>parts.find(p=>p.id===id);
const label=p=>p.type==='Вход'?p.name:p.type+'·'+p.id;
function make(type,x,y,links=[]){
 const id=next++;
 const p={id,type,x,y,links:type==='Вход'?[]:Array.from({length:type==='NOT'?1:2},(_,i)=>links[i]??null),bit:0};
 if(type==='Вход') p.name=inputNames.find(n=>!inputs().some(p=>p.name.toUpperCase()===n));
 parts.push(p); return p;
}
function applyFormula(){
 let parsed;
 try { parsed=parseFormula($('formula').value); }
 catch(error){
  $('formula').setAttribute('aria-invalid','true');
  $('formulaMessage').textContent=error.message+' Ниже — предыдущий расчёт.';
  return;
 }
 parts=[];next=1;
 for(const node of parsed.nodes){
  const part=make(node.type,0,0,node.links);
  if(node.name)part.name=node.name;
 }
 target=parsed.output;
 clearSelection();arrange();
 $('formula').removeAttribute('aria-invalid');
 $('formulaMessage').textContent='Таблица и схема построены.';
}
function example(){$('formula').value='c ⊕ ¬a';applyFormula()}
function clearSelection(){focusedGate=null;page=0;source=null;practice=false;checked=false;answers={}}
function reset(){
 clearSelection();render();
 $('formula').value='';$('formula').removeAttribute('aria-invalid');
 $('formulaMessage').textContent='Ручной режим. Ввод новой формулы заменит схему.';
}
$('formulaForm').onsubmit=e=>{e.preventDefault();applyFormula()};
$('formula').oninput=()=>{
 $('formula').removeAttribute('aria-invalid');
 $('formulaMessage').textContent='Нажмите «Рассчитать», чтобы обновить таблицу и схему.';
};
function evaluate(bits){
 const values={},steps=[],visiting=new Set();
 function visit(id){
  if(id in values)return values[id];
  const p=find(id);
  if(!p)throw Error('Выберите выход схемы.');
  if(visiting.has(id))throw Error('Цикл соединений у '+label(p)+'.');
  visiting.add(id);
  const operands=p.links.map((other,i)=>{
   if(other===null)throw Error('Подключите вход '+(i+1)+' элемента '+label(p)+'.');
   return visit(other);
  });
  const value=p.type==='Вход'?bits[p.name]:gates[p.type](...operands);
  if(p.type!=='Вход')steps.push({p,operands,value});
  visiting.delete(id);values[id]=value;return value;
 }
 return {value:visit(target),steps,values};
}
function button(text,action,cls,title){
 const b=document.createElement('button');b.textContent=text;b.onclick=action;
 if(cls)b.className=cls;if(title)b.setAttribute('aria-label',b.title=title);
 return b;
}
function connect(p,i){
 if(source===null){$('hint').textContent='Сначала выберите выходной контакт справа от элемента.';return}
 p.links[i]=source;reset();
}
function render(){
 const board=$('board');board.style.minWidth=Math.max(700,...parts.map(p=>p.x+153))+'px';
 board.style.height=Math.max(272,...parts.map(p=>p.y+97))+'px';
 $('count').textContent='Элементов: '+parts.length;
 $('hint').textContent=source===null?'Для соединения нажмите правый контакт источника, затем левый контакт получателя.':'Выберите левый контакт получателя.';
 $('nodes').replaceChildren();$('target').replaceChildren();
 parts.forEach(p=>{
  $('target').add(new Option(label(p),p.id,false,p.id===target));
  const el=document.createElement('div');el.className='node'+(p.id===target?' output':'');el.dataset.kind=p.type;el.id='gate-'+p.id;el.classList.toggle('traced',p.id===focusedGate);el.style.left=p.x+'px';el.style.top=p.y+'px';
  el.append(button('×',()=>{parts=parts.filter(q=>q!==p);parts.forEach(q=>q.links=q.links.map(id=>id===p.id?null:id));if(target===p.id)target=parts.at(-1)?.id??null;reset()},'remove','Удалить '+label(p)));
  const sub=document.createElement('small');sub.textContent=p.id===target?'Выход схемы':p.type==='Вход'?'Вход':'Элемент '+p.id;el.append(sub);
  const name=document.createElement('b');name.textContent=p.type==='Вход'?p.name:p.type;el.append(name);
  if(p.type==='Вход')el.append(button(p.bit,()=>{p.bit=1-p.bit;render()},p.bit?'bit high':'bit', 'Переключить '+p.name));
  const port=button('',()=>{source=source===p.id?null:p.id;render()},'port out'+(source===p.id?' active':''),'Соединить выход '+label(p));port.id='out'+p.id;el.append(port);
  p.links.forEach((_,i)=>{const pin=button('',()=>connect(p,i),'port in','Подключить вход '+(i+1)+' '+label(p));pin.style.top=(100*(i+1)/(p.links.length+1))+'%';pin.id='in'+p.id+'-'+i;el.append(pin)});
  $('nodes').append(el);
 });
 draw();results();
}
function draw(){
 const board=$('board'), c=board.querySelector('canvas'), bounds=board.getBoundingClientRect();
 c.width=board.clientWidth;c.height=board.clientHeight;
 const ctx=c.getContext('2d');ctx.strokeStyle='#588267';ctx.lineWidth=2.5;
 function point(id){const r=$(id).getBoundingClientRect();return [r.left+r.width/2-bounds.left,r.top+r.height/2-bounds.top]}
 parts.forEach(p=>p.links.forEach((id,i)=>{
  if(id===null)return;
  const [x,y]=point('out'+id),[u,v]=point('in'+p.id+'-'+i);
  ctx.strokeStyle=p.id===focusedGate?'#ffca72':'#80dcd2';ctx.lineWidth=p.id===focusedGate?4:2.5;
  ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+65,y,u-65,v,u,v);ctx.stroke();
 }));
}
function traceGate(p, seq){
 inputs().forEach((input,i)=>input.bit=seq[i]);
 focusedGate=p.id;
 render();
 $('gate-'+p.id).scrollIntoView({block:'nearest',inline:'center'});
 const bits=Object.fromEntries(inputs().map(input=>[input.name,input.bit]));
 const step=evaluate(bits).steps.find(s=>s.p.id===p.id);
 const expression=p.type==='NOT'?'NOT '+step.operands[0]:step.operands.join(' '+p.type+' ');
 $('hint').textContent=label(p)+' · '+expression+' = '+step.value+' · выделены входящие соединения';
}
function results(){
 $('variables').replaceChildren();
 const table=$('table'),steps=$('steps');table.replaceChildren();steps.replaceChildren();$('signal').textContent='';
 $('practice').textContent=practice?'К просмотру':'Самопроверка';
 const ins=inputs(),bits=Object.fromEntries(ins.map(p=>[p.name,p.bit]));
 const total=2**ins.length;
 const first=page*pageSize, end=Math.min(total,first+pageSize);
 $('prev').disabled=page===0;
 $('nextPage').disabled=end===total;
 $('range').textContent=(first+1)+'–'+end+' из '+total;
 $('compact').disabled=practice;
 let current;
 try{current=evaluate(bits)}catch(e){table.textContent=e.message;steps.textContent='Для разбора нужна собранная схема.';return}
 const analysis=$('variables');analysis.replaceChildren();
 for(const result of analyzeVariables(ins.map(p=>p.name), bits=>evaluate(bits).value)){
  const line=document.createElement('p');
  line.textContent=result.fictitious
   ? result.name+' — фиктивная. При её переключении выход сохраняется во всех парах наборов.'
   : result.name+' — существенная. При '+Object.entries(result.bits).map(([name,value])=>name+' = '+value).join(', ')+
     ' выход '+result.zero+'; если изменить только '+result.name+' на 1, выход '+result.one+'.';
  analysis.append(line);
 }
 if(!practice||checked){
 $('signal').textContent='Выход '+current.value;
 for(const {p,operands,value} of current.steps){
  const row=document.createElement('div');row.className='step';const code=document.createElement('code');
  code.textContent=(operands.length===1?'NOT '+operands[0]:operands.join(' '+p.type+' '))+' = '+value;
  row.append(label(p),code);steps.append(row)
 }
 if(!current.steps.length)steps.textContent='На выход подан входной сигнал.';
 }else steps.textContent='Введите значения в таблицу и нажмите «Проверить страницу».';
 const t=document.createElement('table'),head=t.createTHead().insertRow();
 const allColumns=current.steps.map(s=>s.p);
 const columns=$('compact').checked && !practice ? allColumns.slice(-1) : allColumns;
 for(const title of [...ins.map(p=>p.name),...columns.map(label)]){
 const th=document.createElement('th');th.textContent=title;head.append(th)}
 const body=t.createTBody();let filled=0,errors=0;
 for(let k=first;k<end;k++){
 const seq=ins.map((_,i)=>(k>>(ins.length-i-1))&1),row=body.insertRow();
 if(ins.every((p,i)=>p.bit===seq[i]))row.className='selected';
 const r=evaluate(Object.fromEntries(ins.map((p,i)=>[p.name,seq[i]])));
 seq.forEach(v=>row.insertCell().textContent=v);
 row.onclick=()=>{if(!practice){ins.forEach((p,i)=>p.bit=seq[i]);render()}};
 columns.forEach(p=>{
 const cell=row.insertCell(),v=r.values[p.id],key=k+'-'+p.id;
 if(!practice){cell.append(button(v,event=>{event.stopPropagation();traceGate(p,seq)},'trace-value','На схеме: '+label(p)+', входы '+seq.join('')));return}
 const field=document.createElement('select');for(const val of ['','0','1'])field.add(new Option(val||'·',val));
 field.value=answers[key]??'';field.setAttribute('aria-label',seq.join('')+' '+label(p));
 field.onchange=()=>{answers[key]=field.value;checked=false;results()};cell.append(field);
 if(checked&&field.value!==''){filled++;const ok=Number(field.value)===v;if(!ok)errors++;cell.className=ok?'right':'wrong';cell.append(ok?' ✓':' ≠ '+v);if(!ok)cell.append(button('На схеме',()=>traceGate(p,seq),'trace-value'))}
 })
 }
 table.append(t);
 if(practice){table.append(button('Проверить страницу',()=>{checked=true;results()}));if(checked)table.append('  Проверено: '+filled+' · Ошибок: '+errors)}
}
function arrange(){
 const depths=new Map(), visiting=new Set();
 function depth(p){
  if(depths.has(p.id))return depths.get(p.id);
  if(visiting.has(p.id))throw Error('Исправьте цикл у '+label(p)+' перед раскладкой.');
  visiting.add(p.id);
  const parents=p.links.filter(id=>id!==null).map(find);
  const level=parents.length?1+Math.max(...parents.map(depth)):0;
  visiting.delete(p.id);
  depths.set(p.id,level);
  return level;
 }
 try{parts.forEach(depth)}catch(e){$('hint').textContent=e.message;return}
 const rows=[];
 parts.forEach(p=>{
  const col=depths.get(p.id), row=rows[col]||0;
  p.x=45+185*col;p.y=30+104*row;rows[col]=row+1;
 });
 render();
}
$('layout').onclick=arrange;
$('compact').onchange=results;
$('prev').onclick=()=>{page--;checked=false;results()};
$('nextPage').onclick=()=>{page++;checked=false;results()};
$('kind').value='AND';
$('add').onclick=()=>{
 const type=$('kind').value;if(type==='Вход'&&inputs().length>=inputNames.length){$('hint').textContent='Можно добавить до восьми входов.';return}
 let slot=0;
 const position=i=>({x:40+(i%4)*170,y:32+Math.floor(i/4)*104});
 let pos=position(slot);
 while(parts.some(q=>Math.abs(pos.x-q.x)<135 && Math.abs(pos.y-q.y)<91))pos=position(++slot);
 const p=make(type,pos.x,pos.y);
 target=p.id;reset();$('hint').textContent='Добавлен '+label(p)+'. Соедините контакты.';document.querySelector('.scroll').scrollTo({top:p.y-80,left:p.x-120});
};
$('target').onchange=e=>{target=Number(e.target.value);reset()};
$('demo').onclick=example;$('empty').onclick=()=>{parts=[];next=1;target=null;reset()};
$('practice').onclick=()=>{practice=!practice;checked=false;results()};
window.addEventListener('resize',draw);example();
