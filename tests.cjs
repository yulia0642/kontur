const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const context={};vm.createContext(context);
vm.runInContext(fs.readFileSync(__dirname+'/formula.js','utf8')+'\nthis.parse=parseFormula;this.analyze=analyzeVariables;',context);
const gates={AND:(a,b)=>a&b,OR:(a,b)=>a|b,XOR:(a,b)=>a^b,NOT:a=>1-a,NAND:(a,b)=>1-(a&b),NOR:(a,b)=>1-(a|b)};
function compile(text){
 const parsed=context.parse(text);
 return bits=>{
 const values=[];
 parsed.nodes.forEach(n=>values.push(n.type==='Вход'?bits[n.name]:gates[n.type](...n.links.map(id=>values[id-1]))));
 return values[parsed.output-1];
 };
}
let checks=0;
for(const [text,names,expected] of [
 ['𝑐 ⊕ ¬𝑎',['a','c'],x=>x.c^(1-x.a)],['c ^ (not a)',['a','c'],x=>x.c^(1-x.a)],
 ['a or b and c',['a','b','c'],x=>x.a|(x.b&x.c)],
 ['(a or b) and (not c xor d)',['a','b','c','d'],x=>(x.a|x.b)&((1-x.c)^x.d)],
 ['a nand b nor c',['a','b','c'],x=>1-((1-(x.a&x.b))|x.c)],
 ['a xor a',['a'],()=>0],['a or not a',['a'],()=>1],
 ['a|b|c|d|e|f|g|h',[...'abcdefgh'],x=>Number(Object.values(x).some(Boolean))]
]){
 const calculate=compile(text);
 for(let i=0;i<2**names.length;i++){
  const bits=Object.fromEntries(names.map((n,j)=>[n,(i>>j)&1]));
  assert.equal(calculate(bits),expected(bits),text);checks++;
 }
}
for(const text of ['', 'a ^', '(a', 'a b', 'a + b','a|b|c|d|e|f|g|h|i']){
 assert.throws(()=>context.parse(text));checks++;
}
for(const [text,expected] of [['a or (a and b)',[false,true]],['a xor a',[true]],['a xor b',[false,false]]]){
 const names=text.includes('b')?['a','b']:['a'];
 assert.deepEqual(Array.from(context.analyze(names,compile(text)),x=>x.fictitious),expected);checks++;
}
console.log(checks+' проверок пройдено.');
