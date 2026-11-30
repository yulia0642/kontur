'use strict';

// Приоритет растёт от OR к AND. NOT разбирается как префикс.
const formulaOperators = new Map([
  ['∨', 'OR'], ['|', 'OR'], ['or', 'OR'],
  ['↓', 'NOR'], ['nor', 'NOR'],
  ['⊕', 'XOR'], ['^', 'XOR'], ['xor', 'XOR'],
  ['∧', 'AND'], ['&', 'AND'], ['and', 'AND'],
  ['↑', 'NAND'], ['nand', 'NAND'],
  ['¬', 'NOT'], ['!', 'NOT'], ['not', 'NOT']
]);
const precedence = {OR: 1, NOR: 1, XOR: 2, AND: 3, NAND: 3};

function parseFormula(source) {
  const tokens = source.normalize('NFKC').match(/[A-Za-z]+|[^\s]/gu) || [];
  const nodes = [];
  const variables = new Map();
  let index = 0;
  if (!tokens.length) throw Error('Введите формулу.');
  if (tokens.length > 96) throw Error('Сократите формулу до 96 переменных, знаков операций и скобок в сумме.');

  function append(type, links, name) {
    nodes.push({type, links, name});
    return nodes.length;
  }
  function operand() {
    const token = tokens[index++];
    if (!token) throw Error('В конце формулы ожидается переменная или выражение в скобках.');
    if (formulaOperators.get(token.toLowerCase()) === 'NOT') return append('NOT', [operand()]);
    if (token === '(') {
      const result = expression(1);
      if (tokens[index++] !== ')') throw Error('Ожидается закрывающая скобка.');
      return result;
    }
    if (!/^[a-z]$/i.test(token)) throw Error('Ожидается переменная или выражение, получено «' + token + '».');
    const name = token.toLowerCase();
    if (!variables.has(name)) {
      if (variables.size === 8) throw Error('Можно использовать до восьми разных переменных.');
      variables.set(name, append('Вход', [], name));
    }
    return variables.get(name);
  }
  function expression(minimum) {
    let left = operand();
    while (index < tokens.length) {
      const type = formulaOperators.get(tokens[index].toLowerCase());
      if (!(precedence[type] >= minimum)) break;
      index++;
      left = append(type, [left, expression(precedence[type] + 1)]);
    }
    return left;
  }
  const output = expression(1);
  if (index < tokens.length) throw Error('Лишний знак или пропущена операция перед «' + tokens[index] + '».');
  return {nodes, output};
}

// Сравниваем пары наборов, различающиеся ровно одним входом.
function analyzeVariables(names, calculate) {
  return names.map((name, position) => {
    for (let mask = 0; mask < 2 ** names.length; mask++) {
      if (mask & (1 << position)) continue;
      const bits = Object.fromEntries(names.map((key, i) => [key, (mask >> i) & 1]));
      const zero = calculate(bits);
      const one = calculate({...bits, [name]: 1});
      if (zero !== one) return {name, fictitious: false, bits, zero, one};
    }
    return {name, fictitious: true};
  });
}
