'use strict';
const operations = [
 ['NOR · стрелка Пирса','A ↓ B = ¬(A ∨ B)','Сигнал равен 1 только тогда, когда оба входа равны 0.',gates.NOR],
 ['NAND · штрих Шеффера','A | B = ¬(A ∧ B)','Сигнал равен 0 только тогда, когда оба входа равны 1.',gates.NAND],
 ['NOT · отрицание','¬A','Меняет 0 на 1 и 1 на 0.',gates.NOT],
 ['AND · конъюнкция','A ∧ B','Оба входа должны быть равны 1.',gates.AND],
 ['OR · дизъюнкция','A ∨ B','Достаточно единицы хотя бы на одном входе.',gates.OR],
 ['XOR · исключающее ИЛИ','A ⊕ B','Единица получается при разных входных значениях.',gates.XOR],
 ['Импликация','A → B = ¬A ∨ B','Утверждение «если A, то B» ложно только при A = 1 и B = 0.',(a,b)=>(1-a)|b],
 ['Эквивалентность','A ↔ B = ¬(A ⊕ B)','Единица получается при совпадении входных значений.',(a,b)=>1-(a^b)]
];
const laws = [
 ['Де Морган · отрицание ИЛИ','¬(A ∨ B) ≡ ¬A ∧ ¬B','Отрицание дизъюнкции даёт конъюнкцию двух отрицаний.',gates.NOR,(a,b)=>(1-a)&(1-b)],
 ['Де Морган · отрицание И','¬(A ∧ B) ≡ ¬A ∨ ¬B','Отрицание конъюнкции даёт дизъюнкцию двух отрицаний.',gates.NAND,(a,b)=>(1-a)|(1-b)],
 ['Двойное отрицание','¬(¬A) ≡ A','Две последовательные инверсии восстанавливают исходный сигнал.',a=>1-(1-a),a=>a],
 ['Поглощение','A ∨ (A ∧ B) ≡ A','При A = 1 первая часть уже даёт единицу. При A = 0 обе части равны нулю.',(a,b)=>a|(a&b),a=>a],
 ['Распределительный закон','A ∧ (B ∨ C) ≡ (A ∧ B) ∨ (A ∧ C)','Распределяем общий множитель A по двум слагаемым. В обратную сторону A можно вынести за скобки.',(a,b,c)=>a&(b|c),(a,b,c)=>(a&b)|(a&c)],
 ['Склеивание','(A ∧ B) ∨ (A ∧ ¬B) ≡ A','Выносим A за скобки. В скобках остаётся B ∨ ¬B, что при любом B равно 1.',(a,b)=>(a&b)|(a&(1-b)),a=>a]
];
function fillLesson(items, selectId, prefix){
 const select=$(selectId);
 items.forEach(([title],i)=>select.add(new Option(title,i)));
 function show(){
  const [,formula,meaning,left,right]=items[Number(select.value)];
  $(prefix+'Formula').textContent=formula;
  $(prefix+'Meaning').textContent=meaning;
  const table=$(prefix+'Table');table.replaceChildren();
  const names=['A','B','C'].slice(0,left.length);
  const head=table.createTHead().insertRow();
  for(const title of names.concat(right?['Слева','Справа']:['Результат'])){
   const th=document.createElement('th');th.textContent=title;head.append(th);
  }
  const body=table.createTBody();
  for(let i=0;i<2**names.length;i++){
   const bits=names.map((_,j)=>(i>>(names.length-1-j))&1);
   const row=body.insertRow();
   const values=[...bits,left(...bits)];
   if(right)values.push(right(...bits));
   values.forEach(value=>row.insertCell().textContent=value);
  }
 }
 select.onchange=show;show();
}
fillLesson(operations,'operation','op');
fillLesson(laws,'law','law');
function showSection(){
 const theory=location.hash==='#theory';
 $('editor').hidden=theory;$('theory').hidden=!theory;
 document.querySelectorAll('header nav a').forEach(a=>{
  if(a.hash===(theory?'#theory':'#editor'))a.setAttribute('aria-current','page');
  else a.removeAttribute('aria-current');
 });
 if(!theory)draw();
}
window.addEventListener('hashchange',showSection);
showSection();
