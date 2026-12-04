// ═══════════════════════════════════════════
// UI — CRIAÇÃO (fase 11, E3/E7): 4 etapas, 3 interlúdios e a crônica.
// Protótipo: canvas 91906058 (Criacao.dc.html). Regras: R6 (dados rolam uma vez), nível sempre 1.
// ═══════════════════════════════════════════
const CR_ETAPAS = ['Sangue', 'Raízes', 'Coração', 'Ofício'];   // E19: (1) raça + fase da vida · (2) onde cresceu + lealdade · (3) problema + o que move · (4) ofício
const CR_PONTOS = 4;                                 // D90: pontos de caminho no nível 1 (2 + 2 × 1)
const CR_CAM_N = 2;                                  // D90: caminhos liberados no nível 1
const CR_KIT_DEFESA = 1;                             // armadura leve do kit inicial (REG-EQUIP-INI)
const CR_NOMES = ['Ilwen', 'Tarek', 'Brunna', 'Maelis', 'Doran', 'Yara', 'Kesh', 'Corvo', 'Lisandra', 'Oto'];
const CR_CAMINHOS = ['chama', 'mares', 'raiz', 'sopro', 'veu'];
const CR_DIVISOR = '<svg aria-hidden="true" class="cr-div" viewBox="0 0 120 16"><path d="M2 8h46M72 8h46" stroke="currentColor" stroke-width="1.5"/><path d="M60 2l6 6-6 6-6-6z" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
let wzSel = novaSelecao();

function novaSelecao() {
  // E19: historia = tela de rolagens da etapa; viuOficio = já chegou em Ofício (valores à vista); fotoOrig = original + ajuste do recorte
  return { etapa: 1, historia: false, cronica: false, viuOficio: false, nome: '', foto: null, fotoOrig: null,
    rId: null, hId: null, idadeId: null, assocId: null, estId: null, motId: null, cId: null,
    camLib: [], caminhos: [], rolls: { FOR: null, VIG: null, AGI: null, INT: null, VONT: null, idade: null, pf: null } };   // E16: base 1d4 por atributo
}
const crD4 = () => 1 + Math.floor(Math.random() * 4);
const crSorteia = obj => { const k = Object.keys(obj); return k[Math.floor(Math.random() * k.length)]; };
const crMin = t => t ? t.charAt(0).toLowerCase() + t.slice(1) : '';

// E17: associação dá +1 no atributo dela para qualquer classe (Mercantes = AGI).
function crAttrAssoc(id, cId) {
  const a = ASSOCIACOES[id];
  if (!a || !a.attr) return null;
  return a.attr;
}
function crImpactoAssoc(id) {
  if (id === 'none') return 'sem bônus';
  return `+1 ${ASSOCIACOES[id].attr}`;
}
const crPf = () => wzSel.motId ? PONTOS_FRACOS[MOTIVACOES[wzSel.motId].pfId] : null;

// Atributos da prévia: dado não rolado conta 0. Piso 1 (D80) só quando a base já foi rolada.
function crAttrs(rolls) {
  const r = rolls || wzSel.rolls;
  const s = wzSel, v = { idade: r.idade || 0, pf: r.pf || 0 };
  ATTRS.forEach(k => { v[k] = r[k] || 0; });
  return calcAttrsV15(s.rId, s.cId, s.hId, s.idadeId, s.assocId, s.estId, s.motId, v, 1, ATTRS.some(k => !r[k]));
}
function crPerdaPf() {
  const pf = crPf();
  if (!pf || !wzSel.rolls.pf) return 0;
  return crAttrs({ ...wzSel.rolls, pf: 0 })[pf.attr] - crAttrs()[pf.attr];
}

// ── O que falta em cada etapa ──
function crFaltas(n) {
  const s = wzSel, f = [];
  if (n === 1) { if (!s.nome.trim()) f.push('nome'); if (!s.rId) f.push('raça'); if (!s.idadeId) f.push('fase da vida'); }
  if (n === 2) { if (!s.hId) f.push('onde cresceu'); if (!s.assocId) f.push('lealdade'); }
  if (n === 3) { if (!s.estId) f.push('estilo'); if (!s.motId) f.push('motivação'); }
  if (n === 4) { if (!s.cId) f.push('ofício'); else if (s.camLib.length < CR_CAM_N) f.push(`${CR_CAM_N} caminhos`); else if (!s.caminhos.length) f.push('uma habilidade'); }
  return f;
}
// E19: dados da etapa 1 (5 de base + idade) e da etapa 3 (peso da fraqueza); a etapa 2 não tem dado.
function crDadosPendentes(n) {
  const r = wzSel.rolls;
  if (n === 1) return ATTRS.filter(k => !r[k]).length + (wzSel.idadeId && !r.idade ? 1 : 0);
  if (n === 3) return wzSel.motId && !r.pf ? 1 : 0;
  return 0;
}
const crEtapaOk = n => !crFaltas(n).length && !crDadosPendentes(n);
const crPodeIr = n => { for (let i = 1; i < n; i++) if (!crEtapaOk(i)) return false; return true; };
// E19 (passo 20): valores ocultos até chegar em Ofício pela 1ª vez; depois, sempre à vista.
const crVe = () => wzSel.viuOficio;
function crIrEtapa(n) {
  const s = wzSel;
  s.etapa = Math.max(1, Math.min(4, n)); s.historia = false; s.cronica = false;
  if (s.etapa === 4) s.viuOficio = true;
}

// ── Crônica (E7) ──
// Uma frase fechada por escolha; só aparece na crônica final (E19), nunca nos cards.
// Caminhos não geram frase. Frases sem gênero: o nome é o único sujeito explícito.
const CR_CRONICA = {
  selo: 'E aqui a tinta para, porque o resto ainda não aconteceu. O que vier depois será escrito à mesa, a cada rolar de dados.',
  raca: {
    elfo:    'Veio do sangue dos elfos, e a magia lhe corre nas veias como regato de degelo: mansa, contínua, sem nunca secar.',
    humano:  'Veio do sangue dos homens, sem herança de feitiço alguma, só uma teimosia que já dobrou ferro que magia nenhuma dobrou.',
    anao:    'Veio do sangue dos anões, gente talhada na pedra da montanha; onde pisa, o chão aprende a não ceder.',
    demonio: 'Veio do sangue do abismo, e as velas tremem quando entra no salão; há quem se ajoelhe, há quem fuja, mas ninguém fica indiferente.',
  },
  hist: {
    sabio:  'Cresceu no alto de uma torre, entre pergaminhos amarelados e velhos ranzinzas que discutiam estrelas até a última vela.',
    work:   'Cresceu entre o arado e a colheita, e aprendeu cedo que a terra só dá a quem lhe dá as mãos.',
    runner: 'Cresceu na estrada, dormindo sob carroças e constelações, e conhece mais tavernas do que muito rei conhece vassalos.',
    atleta: 'Cresceu na vida boêmia, entre alaúdes, dados e canecas, e sempre pagou a conta da noite com um sorriso.',
    herd:   'Cresceu atrás de muros de família, com brasão bordado no peito e mesa farta, sem nunca ter conhecido o frio.',
  },
  idade: {
    jovem:  'Ainda é broto novo; a espada pesa mais do que deveria, e cada dia traz uma lição que arde.',
    adulto: 'Está no verão da vida, quando o braço é firme e a estrada já não assusta.',
    idoso:  'Já tem neve nos cabelos e cicatrizes que contam histórias; viu reis subirem e caírem, e pouca coisa ainda espanta esses olhos.',
  },
  assoc: {
    none:      'Não jurou bandeira a senhor algum; o vento é seu único suserano, e a estrada, sua única lei.',
    imperio:   'Dobrou o joelho diante da Coroa e carrega o nome do Império como escudo pesado demais para soltar.',
    merc:      'Selou pacto com os Mercantes, onde toda palavra tem preço e toda lealdade cabe numa balança.',
    demon:     'Bebeu do mesmo cálice que os demônios, e sabe que esse vinho, cedo ou tarde, cobra a taça inteira.',
    tribo_elf: 'Senta-se ao fogo da Tribo Anciã, guardiã de costumes que já eram velhos quando os primeiros reinos ainda eram aldeias.',
  },
  est: {
    analitico:   'Diante do perigo, observa antes de mover um dedo; conta as sombras, mede os passos e só então decide.',
    agressivo:   'Diante do perigo, não espera o segundo aviso; a lâmina sai da bainha antes que a pergunta termine.',
    protetor:    'Diante do perigo, põe o próprio corpo entre a fera e os pequenos, muralha que ninguém mandou erguer.',
    preciso:     'Diante do perigo, guarda a flecha até o instante exato, porque um golpe certeiro vale mais que dez desesperados.',
    diplomatico: 'Diante do perigo, tenta primeiro a palavra, que já abriu mais portões de castelo que qualquer aríete.',
  },
  mot: {
    forte:     'Quer provar, a si e ao mundo, que tem força bastante para que seu nome não caia no esquecimento.',
    perdido:   'Caminha atrás de algo, ou de alguém, que se perdeu, e procura em cada rosto, cada ruína, cada estalagem.',
    magia:     'Persegue uma magia que nenhum mestre soube explicar, escrita em runas que ainda parecem rir de quem as lê.',
    proteger:  'Jurou ser abrigo de quem não tem abrigo, e esse juramento pesa mais que qualquer armadura.',
    horizonte: 'Tem fome do que existe além do último mapa, onde os cartógrafos desenhavam dragões por falta de coragem de ir ver.',
    legado:    'Carrega uma missão herdada, passada de mão em mão como espada de família, e não aceita ser o elo que se quebra.',
    perda:     'Carrega uma perda que nenhum inverno curou, e caminha para que essa dor um dia vire canção, não ferida.',
    entender:  'Quer entender o desenho do mundo e descobrir em que canto dessa tapeçaria foi bordado o próprio nome.',
    treino:    'Treina antes do galo e depois da lua, porque não aceita que suor algum seja maior que o seu.',
    seguir:    'Segue em frente custe o que custar; se houver muro, escala; se houver rei, contorna; se houver abismo, salta.',
  },
  pf: {
    orgulho:    'Mas o orgulho é pedra no sapato; na hora em que mais precisa curvar a cabeça, ela teima em ficar erguida.',
    impulso:    'Mas, quando alguém querido grita por socorro, o juízo se cala e as pernas correm antes do plano.',
    isolamento: 'Mas pedir ajuda lhe queima a garganta, e prefere carregar o fardo sem ninguém ao lado.',
    medo:       'Mas mora em seu peito um medo antigo, o de vacilar justamente quando o destino olhar em sua direção.',
    recolhe:    'Mas, quando a tempestade aperta, fecha as portas da alma e some, como bicho que se esconde na toca.',
  },
  classe: {
    soldado: 'Ergueu escudo e lança no ofício de soldado, onde a disciplina é oração e a fileira é família.',
    monge:   'Abraçou o ofício de monge e fez do próprio corpo um mosteiro; cada golpe é prece, cada respiro é regra.',
    pastor:  'Tomou o cajado do ofício de pastor, e sua voz guarda o rebanho tanto quanto condena os lobos.',
    barbaro: 'Seguiu o ofício de bárbaro, e cada ferida recebida vira lenha na fogueira da próxima investida.',
    bardo:   'Escolheu o ofício de bardo e luta como quem compõe, com ritmo, com pausa, com a nota certa na hora certa.',
    cacador: 'Seguiu o ofício de caçador, lendo rastros na lama e silêncios na mata, e sabe esperar mais que a própria presa.',
    mago:    'Entrou no ofício de mago e estuda a magia como quem doma cavalo bravo, com paciência, até que ela obedeça.',
    xama:    'Aceitou o ofício de xamã e conversa com espíritos que dançam onde os outros só enxergam fumaça.',
  },
};

// Frases do capítulo (2 Origem, 3 Coração, 4 Ofício) para uma seleção ou personagem salvo.
function crCapitulo(n, sel) {
  const C = CR_CRONICA, mot = sel.motId && MOTIVACOES[sel.motId];
  const f = n === 2 ? [C.raca[sel.rId], C.hist[sel.hId], C.idade[sel.idadeId], C.assoc[sel.assocId]]
          : n === 3 ? [C.est[sel.estId], mot && C.mot[sel.motId], mot && C.pf[mot.pfId]]
          : n === 4 ? [C.classe[sel.cId]] : [];
  return f.filter(Boolean);
}
// Crônica inteira: 3 parágrafos + selo. O 1º começa pelo nome.
function crCronicaDe(sel) {
  const nome = (sel.nome || '').trim() || 'Seu personagem';
  const p = [2, 3, 4].map(n => crCapitulo(n, sel).join(' ')).filter(Boolean);
  if (p[0]) p[0] = `${nome} ${crMin(p[0])}`;
  return p.concat(CR_CRONICA.selo);
}
const crDadoTxt = (r, k) => r ? `+${r} ${k} (dado ${r})` : `+1d4 ${k}`;

// ── Render ──
function renderCriacao() {
  const s = wzSel;
  document.getElementById('cr-cancelar').classList.toggle('oculto', !currentChar);
  document.getElementById('cr-etapas').innerHTML = CR_ETAPAS.map((nome, i) => {
    const n = i + 1, cur = n === s.etapa, feita = n < s.etapa;
    return `<li><span aria-hidden="true" class="cr-barra${cur ? ' cur' : feita ? ' feita' : ''}"></span>
      <button type="button" data-cr="ir" data-n="${n}" ${cur ? 'aria-current="step"' : ''} ${crPodeIr(n) ? '' : 'disabled'}>${nome}</button></li>`;
  }).join('');
  const corpo = document.getElementById('criacao-corpo');
  // E19: nome e foto no topo de toda tela; na crônica, a foto vai acima da história.
  corpo.innerHTML = s.cronica ? htmlCronicaCr()
    : htmlQuemCr() + (s.historia ? htmlRolagensCr() : s.etapa === 4 ? htmlOficioCr() : htmlEscolhasCr());
  renderRodapeCr();
}

function htmlQuemCr() {
  const s = wzSel;
  return `<section class="cr-quem" aria-label="Nome e foto">
    <label class="cr-foto${s.foto ? ' com' : ''}">
      ${s.foto ? `<img src="${s.foto}" alt="Foto do personagem">` : 'Adicionar foto'}
      <input type="file" accept="image/*" id="cr-foto" class="cr-arquivo" aria-label="${s.foto ? 'Trocar foto' : 'Adicionar foto'}">
    </label>
    <div class="cr-campo">
      <label for="cr-nome" class="suave">Nome do personagem</label>
      <input id="cr-nome" type="text" maxlength="40" autocomplete="off" value="${esc(s.nome)}" placeholder="Como vão te chamar na mesa">
      ${s.foto ? `<div class="cr-foto-acoes"><button type="button" class="btn btn-texto" data-cr="ajustarFoto">Ajustar foto</button>
        <button type="button" class="btn btn-texto cr-tirar" data-cr="semfoto">Tirar foto</button></div>` : ''}
    </div></section>`;
}

// E7c: card só com nome e efeito; o texto lúdico fica para a crônica. E19: o efeito só aparece depois de Ofício.
function crCard(chave, id, nome, texto, impacto) {
  const on = wzSel[chave] === id, algum = !!wzSel[chave];
  return `<button type="button" class="cr-opc${on ? ' on' : algum ? ' apagada' : ''}" data-cr="pick" data-k="${chave}" data-v="${id}" aria-pressed="${on}">
    <span class="cr-opc-topo"><strong>${esc(nome)}</strong>${crVe() ? `<span class="cr-imp num">${esc(impacto)}</span>` : ''}</span>
    ${texto ? `<span class="suave cr-opc-txt">${esc(texto)}</span>` : ''}</button>`;
}
function crPainel(rotulo, efeito, neg) {
  return `<div class="cr-painel${neg ? ' neg' : ''}"><span class="cr-faixa" aria-hidden="true"></span>
    <div><span class="cr-pn-rot">${esc(rotulo)}</span><span class="cr-pn-ef num">${esc(efeito)}</span></div></div>`;
}
function crBloco(pergunta, chave, opcoes, efeito) {
  return `<section class="cr-bloco" data-bloco="${chave}"><h3>${pergunta}</h3>
    ${opcoes.map(o => crCard(chave, ...o)).join('')}
    ${wzSel[chave] && crVe() ? crPainel('O que isso muda em você', efeito(wzSel[chave])) : ''}</section>`;
}

function htmlEscolhasCr() {
  const s = wzSel, r = s.rolls;
  if (s.etapa === 1) {
    return `<h2 class="cr-h1">De onde você vem?</h2>` +
      crBloco('Em que sangue você nasceu?', 'rId',
        Object.entries(RACAS).map(([id, x]) => [id, x.nome, null, `+1 ${x.attrRaca}, Defesa ${x.defesa}`]),
        id => `+1 ${RACAS[id].attrRaca} e Defesa ${RACAS[id].defesa}`) +
      crBloco('Em que fase da vida você está?', 'idadeId',
        Object.entries(IDADES).map(([id, x]) => [id, x.nome, null, `+1d4 ${x.attr}`]),
        id => crDadoTxt(r.idade, IDADES[id].attr));
  }
  if (s.etapa === 2) {
    return `<h2 class="cr-h1">O que te formou?</h2>` +
      crBloco('Onde você cresceu?', 'hId',
        Object.entries(HISTORICOS).map(([id, x]) => [id, x.nome, null, `+${x.bonus} ${x.attr}`]),
        id => `+${HISTORICOS[id].bonus} ${HISTORICOS[id].attr}`) +
      crBloco('A quem você deve lealdade?', 'assocId',
        Object.entries(ASSOCIACOES).map(([id, x]) => [id, x.nome, null, crImpactoAssoc(id)]),
        id => id === 'none' ? 'Nenhum atributo muda' : crImpactoAssoc(id));
  }
  const pf = crPf();
  let h = `<h2 class="cr-h1">Como você age?</h2>` +
    crBloco('Como você enfrenta um problema?', 'estId',
      Object.entries(ESTILOS).map(([id, x]) => [id, x.nome, null, `+${x.bonus} ${x.attr}`]),
      id => `+${ESTILOS[id].bonus} ${ESTILOS[id].attr}`) +
    crBloco('O que te move?', 'motId',
      Object.entries(MOTIVACOES).map(([id, x]) => {
        const p = PONTOS_FRACOS[x.pfId];
        return [id, x.texto, `Fraqueza: ${p.nome.toLowerCase()}`, `+1 ${x.attr}, −1d4 ${p.attr}`];
      }),
      id => `+1 ${MOTIVACOES[id].attr}`);
  if (pf) {
    h += `<section class="cr-bloco" data-bloco="pf"><h3>E o que te trava: ${esc(pf.nome.toLowerCase())}</h3>
      ${crVe() ? crPainel('Peso da fraqueza', r.pf ? `−${crPerdaPf()} ${pf.attr} (dado ${r.pf})` : `−1d4 ${pf.attr}`, true)
               : r.pf ? '' : '<p class="suave cr-nota">O peso dessa fraqueza se rola na próxima tela.</p>'}</section>`;
  }
  return h;
}

// modo: 'base' (atributo de base: só o número) · 'oculto' (antes de Ofício: só a face) · nada (bônus com sinal e atributo)
function crDadoCard(rotulo, attr, val, chave, neg, modo) {
  const so = modo === 'base' || modo === 'oculto';
  return `<div class="cr-dado${neg ? ' neg' : ''}"><strong>${esc(rotulo)}</strong>
    ${val ? `<span class="cr-dado-v num">${so ? '' : neg ? '−' : '+'}${val}${so ? '' : ' ' + attr}</span>`
          : `<button type="button" class="btn btn-cheio cr-rolar" data-cr="rolar" data-d="${chave}"${
              modo === 'base' ? ` aria-label="Rolar 1d4 para ${attr}">Rolar` : modo === 'oculto' ? ` aria-label="Rolar 1d4: ${esc(rotulo)}">Rolar 1d4` : `>Rolar 1d4 para ${attr}`}</button>`}</div>`;
}
// E19 (passo 21): o interlúdio ficou só com as rolagens; o texto aparece só na crônica final.
function htmlRolagensCr() {
  const s = wzSel, r = s.rolls, ve = crVe();
  let base = [], dados;
  if (s.etapa === 1) {
    const id = IDADES[s.idadeId];
    base = ATTRS.map(k => crDadoCard(k, k, r[k], k, false, 'base'));
    dados = [crDadoCard(`Dado de idade (${id.nome})`, id.attr, r.idade, 'idade', false, ve ? '' : 'oculto')];
  } else {
    const pf = crPf();
    dados = [crDadoCard(`Peso da fraqueza (${pf.nome})`, pf.attr, r.pf ? (ve ? crPerdaPf() : r.pf) : 0, 'pf', true, ve ? '' : 'oculto')];
  }
  return `<section class="cr-rolagens">
    <h2 class="cr-h1">${s.etapa === 1 ? 'Role os dados de origem' : 'Role o peso da fraqueza'}</h2>
    ${base.length ? `<h3 class="cr-dados-tit">Atributos base: 1d4 em cada</h3><div class="cr-dados cr-dados-base">${base.join('')}</div>` : ''}
    <div class="cr-dados">${dados.join('')}</div>
    <p class="suave cr-nota">Cada dado rola uma vez e não muda se você voltar.</p></section>`;
}
// E19 (passo 21): final = história inteira, com a foto do perfil acima.
function htmlCronicaCr() {
  const s = wzSel, nome = s.nome.trim(), p = crCronicaDe(s), selo = p.pop();
  return `<section class="cr-historia cr-cronica">
    <div class="cr-cron-foto">${s.foto ? `<img src="${s.foto}" alt="Retrato de ${esc(nome)}">` : `<span aria-hidden="true">${esc(nome.charAt(0).toUpperCase())}</span>`}</div>
    ${CR_DIVISOR}
    <h2>Crônica de ${esc(nome)}</h2>
    ${p.map(t => `<p class="narrativa cr-hist-txt">${esc(t)}</p>`).join('')}
    <p class="narrativa cr-hist-fecha">${esc(selo)}</p>${CR_DIVISOR}</section>`;
}

function htmlOficioCr() {
  const s = wzSel;
  let h = `<h2 class="cr-h1">Qual é o seu ofício?</h2><div class="cr-classes">` +
    Object.entries(CLASSES).map(([id, c]) => {
      const on = s.cId === id, algum = !!s.cId;
      return `<button type="button" class="cr-classe${on ? ' on' : algum ? ' apagada' : ''}" data-cr="classe" data-v="${id}" aria-pressed="${on}">
        <strong>${c.nome}</strong><span>Ataca com ${c.atkAttr}, Defesa ${c.defBase}</span></button>`;
    }).join('') + '</div>';
  if (!s.cId) return h + '<p class="suave">Escolha um ofício para ver as habilidades iniciais.</p>';
  const arv = arvoreDe(s.cId), f = s.filtro || 'todos';
  const nos = arv.filter(x => s.camLib.includes(x.caminho) && (f === 'todos' || x.caminho === f));   // D90: só caminhos liberados
  const cams = Object.keys(CAMINHOS).map(c => { const on = s.camLib.includes(c), cheio = !on && s.camLib.length >= CR_CAM_N;
    return `<button type="button" class="btn${on ? ' btn-cheio' : ''}" data-cr="liberar" data-v="${c}" aria-pressed="${on}" ${cheio ? 'disabled' : ''}>${esc(nomeCaminho(c))}</button>`; }).join('');
  h += `<section class="cr-bloco"><div class="cr-hab-topo"><h3>Caminhos</h3>
    <span class="num suave cr-pontos">${s.camLib.length} de ${CR_CAM_N} caminhos</span></div>
    <div class="fc-duas">${cams}</div>
    <p class="suave cr-nota">Escolha 2 caminhos. Você libera mais 1 nos níveis 3, 4 e 5.</p></section>`;
  if (s.camLib.length < CR_CAM_N) return h;
  h += `<section class="cr-bloco"><div class="cr-hab-topo"><h3>Habilidades iniciais</h3>
    <span class="num suave cr-pontos">${s.caminhos.length} de ${CR_PONTOS} pontos</span></div>
    ${htmlPentaCaminhos(f, 'data-cr')}
    ${htmlListaNos(nos, arv, s.caminhos, CR_PONTOS, 'data-cr="base"', { efeito: true })}
    <p class="suave cr-nota">Aprimoramento exige a base do caminho. Troca livre depois, na ficha, fora de combate.</p></section>`;
  return h;
}

function renderRodapeCr() {
  const s = wzSel, A = crAttrs(), atk = s.cId ? CLASSES[s.cId].atkAttr : null, ve = crVe();
  const vida = ve ? (s.rId ? calcHP(s.rId, A, 1) : 5) : '—';
  const def = ve && s.rId && s.cId ? calcDefesa(s.rId, s.cId) + CR_KIT_DEFESA : '—';
  let principal;
  if (s.cronica) {
    const ok = [1, 2, 3, 4].every(crEtapaOk);
    principal = `<button type="button" class="btn btn-cheio cr-avancar" data-cr="criar" ${ok ? '' : 'disabled'}>Criar personagem</button>`;
  } else if (s.historia) {
    const pend = crDadosPendentes(s.etapa);
    principal = `<button type="button" class="btn btn-cheio cr-avancar" data-cr="avancar" ${pend ? 'disabled' : ''}>${pend ? (pend > 1 ? `Role os ${pend} dados para seguir` : 'Role o dado para seguir') : 'Continuar'}</button>`;
  } else {
    const f = crFaltas(s.etapa);
    principal = `<button type="button" class="btn btn-cheio cr-avancar" data-cr="avancar" ${f.length ? 'disabled' : ''}>${
      f.length ? 'Falta: ' + f.join(', ') : (s.etapa === 4 ? 'Ler a crônica' : 'Continuar')}</button>`;
  }
  document.getElementById('cr-rodape').innerHTML = `
    <div class="cr-previa" aria-label="Prévia do personagem">
      <div class="cr-attrs">${ATTRS.map(k => `<div class="${ve && k === atk ? 'atk' : ''}"><span>${k}</span><strong class="num">${ve && wzSel.rolls[k] ? A[k] : '—'}</strong></div>`).join('')}</div>
      <div class="cr-vd num"><span>Vida ${vida}</span><span>Defesa ${def}</span></div>
    </div>
    <div class="cr-acoes">${s.etapa > 1 || s.historia || s.cronica ? '<button type="button" class="btn cr-voltar" data-cr="voltar">Voltar</button>' : ''}${principal}</div>`;
}

// ── Ações ──
function crAvancar() {
  const s = wzSel;
  if (s.cronica) return;
  if (s.historia) { if (!crDadosPendentes(s.etapa)) crIrEtapa(s.etapa + 1); return; }   // rolagens → próxima tela
  if (crFaltas(s.etapa).length) return;
  if (crDadosPendentes(s.etapa)) { s.historia = true; return; }   // escolhas → rolagens (só se ainda falta dado: R6)
  if (s.etapa === 4) { s.cronica = true; return; }                // ofício → crônica
  crIrEtapa(s.etapa + 1);
}
function crVoltar() {
  if (wzSel.cronica) wzSel.cronica = false;
  else if (wzSel.historia) wzSel.historia = false;
  else crIrEtapa(wzSel.etapa - 1);
}
function crPick(chave, v) {
  wzSel[chave] = v;
  // E7e: painel sem aria-live; anuncia só o efeito da escolha depois do render.
  queueMicrotask(() => {
    const el = document.getElementById('cr-anuncio');
    if (!el) return;
    const txt = k => document.querySelector(`[data-bloco="${k}"] .cr-pn-ef`)?.textContent.trim();
    const nome = document.querySelector(`[data-k="${chave}"][data-v="${v}"] strong`)?.textContent.trim();
    const partes = [txt(chave), chave === 'motId' ? txt('pf') && `fraqueza ${txt('pf')}` : null].filter(Boolean);
    if (nome && partes.length) el.textContent = `${nome}: ${partes.join('; ')}.`;
  });
}
function crClasse(id) {
  if (wzSel.cId === id) return;
  wzSel.cId = id; wzSel.caminhos = []; wzSel.filtro = 'todos';
}
function crBase(id) {
  wzSel.caminhos = alternarNoLista(wzSel.caminhos, id, MAHOU.filter(x => x.classe === wzSel.cId), CR_PONTOS, wzSel.camLib);
}
// D90: libera/desfaz um dos 2 caminhos; desfazer tira os nós daquele caminho.
function crLiberar(c) {
  const s = wzSel;
  if (!CR_CAMINHOS.includes(c)) return;
  if (s.camLib.includes(c)) {
    s.camLib = s.camLib.filter(x => x !== c);
    s.caminhos = s.caminhos.filter(id => (MAHOU.find(h => h.id === id) || {}).caminho !== c);
    if (s.filtro === c) s.filtro = 'todos';
  } else if (s.camLib.length < CR_CAM_N) s.camLib = [...s.camLib, c];
}
const CR_DADO_NOME = { idade: 'Dado de idade', pf: 'Peso da fraqueza', FOR: 'FOR base', VIG: 'VIG base', AGI: 'AGI base', INT: 'INT base', VONT: 'VONT base' };
function crRolar(chave) {
  if (wzSel.rolls[chave]) return;              // R6: cada dado rola uma vez
  wzSel.rolls[chave] = crD4();
  dadoPop({ rotulo: CR_DADO_NOME[chave], face: wzSel.rolls[chave] });
  // E7d: anuncia só o resultado; o interlúdio não é relido a cada dado.
  const el = document.getElementById('cr-anuncio');
  if (el) el.textContent = `${CR_DADO_NOME[chave]}: ${wzSel.rolls[chave]}.`;
}

function crAleatorio() {
  const s = wzSel;
  if (!s.nome.trim()) s.nome = CR_NOMES[Math.floor(Math.random() * CR_NOMES.length)];
  s.rId = crSorteia(RACAS); s.hId = crSorteia(HISTORICOS); s.idadeId = crSorteia(IDADES);
  s.assocId = crSorteia(ASSOCIACOES); s.estId = crSorteia(ESTILOS); s.motId = crSorteia(MOTIVACOES);
  s.cId = crSorteia(CLASSES);
  // R6: dado já rolado continua; só rola o que falta.
  [...ATTRS, 'idade', 'pf'].forEach(k => { if (!s.rolls[k]) s.rolls[k] = crD4(); });
  // D90: sorteia 2 caminhos e a base de cada um.
  const cams = [...CR_CAMINHOS];
  s.camLib = [];
  while (s.camLib.length < CR_CAM_N) s.camLib.push(cams.splice(Math.floor(Math.random() * cams.length), 1)[0]);
  s.caminhos = s.camLib.map(c => MAHOU.find(x => x.classe === s.cId && x.tipo === 'base' && x.caminho === c).id);
  s.filtro = 'todos';
  crIrEtapa(4);
}

function crCriar() {
  const s = wzSel;
  for (let n = 1; n <= 4; n++) if (!crEtapaOk(n)) { crIrEtapa(n); return; }
  const nome = s.nome.trim();
  if (lerSaves()[nome]) { showToast('Já existe um personagem com esse nome.'); crIrEtapa(1); return; }
  const char = montarPersonagem({ ...s, nome, nivel: 1, rolls: { ...s.rolls }, caminhos: [...s.caminhos], caminhosLib: [...s.camLib] });
  usarNovoPersonagem(char, s.foto);
  wzSel = novaSelecao();
  irPara('ficha');
  showToast(`${nome} foi criado.`);
  return true;
}

// Foto: reduz para 256px para caber no localStorage.
// ── Foto: recorte e zoom (E19, passo 22) ──
const CR_FOTO_LADO = 256;       // foto salva: quadrada
const CR_FOTO_ORIG = 1024;      // original guardado só na criação, para reajustar
let crCorte = null;             // { img, src, z, x, y, v }: zoom 1–4; x, y = desvio do centro em px do visor; v = lado do visor

function crFoto(arq) {
  if (!arq || !/^image\//.test(arq.type)) return;
  const leitor = new FileReader();
  leitor.onload = () => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, CR_FOTO_ORIG / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      crAbrirCorte({ src: cv.toDataURL('image/jpeg', .9) });
    };
    img.onerror = () => showToast('Não deu para ler essa imagem.');
    img.src = leitor.result;
  };
  leitor.readAsDataURL(arq);
}
function crAbrirCorte(o) {
  if (!o || !o.src) return;
  const img = new Image();
  img.onload = () => { crCorte = { img, src: o.src, z: o.z || 1, fx: o.fx || 0, fy: o.fy || 0 }; renderCorte(); };
  img.onerror = () => showToast('Não deu para ler essa imagem.');
  img.src = o.src;
}
const crCorteEscala = () => crCorte.v / Math.min(crCorte.img.width, crCorte.img.height) * crCorte.z;
// Prende a imagem ao visor (sem borda vazia) e aplica posição e tamanho.
function crCorteAjusta() {
  const c = crCorte, k = crCorteEscala(), mx = (c.img.width * k - c.v) / 2, my = (c.img.height * k - c.v) / 2;
  c.x = Math.max(-mx, Math.min(mx, c.x)); c.y = Math.max(-my, Math.min(my, c.y));
  const el = document.querySelector('#cr-corte .cr-corte-vis img');
  el.style.width = c.img.width * k + 'px'; el.style.height = c.img.height * k + 'px';
  el.style.transform = `translate(calc(-50% + ${c.x}px), calc(-50% + ${c.y}px))`;
}
function renderCorte() {
  const el = document.getElementById('cr-corte'), c = crCorte;
  if (!c) { el.classList.add('oculto'); el.innerHTML = ''; return; }
  el.innerHTML = `<div class="cr-corte" role="dialog" aria-modal="true" aria-labelledby="cr-corte-t">
    <h2 id="cr-corte-t">Ajustar foto</h2>
    <div class="cr-corte-vis" tabindex="0" aria-label="Posição da foto. Arraste ou use as setas."><img src="${c.src}" alt="" draggable="false"></div>
    <label class="cr-corte-zoom" for="cr-zoom">Zoom
      <input type="range" id="cr-zoom" min="1" max="4" step="0.01" value="${c.z}"></label>
    <div class="cr-corte-acoes"><button type="button" class="btn" data-cr="cancelarFoto">Cancelar</button>
      <button type="button" class="btn btn-cheio" data-cr="usarFoto">Usar foto</button></div></div>`;
  el.classList.remove('oculto');
  c.v = el.querySelector('.cr-corte-vis').clientWidth;
  c.x = c.fx * c.v; c.y = c.fy * c.v;
  crCorteAjusta();
  el.querySelector('.cr-corte-vis').focus();
}
function crUsarCorte() {
  const c = crCorte; if (!c) return;
  const k = crCorteEscala(), lado = c.v / k, cx = c.img.width / 2 - c.x / k, cy = c.img.height / 2 - c.y / k;
  const cv = document.createElement('canvas'); cv.width = cv.height = CR_FOTO_LADO;
  cv.getContext('2d').drawImage(c.img, cx - lado / 2, cy - lado / 2, lado, lado, 0, 0, CR_FOTO_LADO, CR_FOTO_LADO);
  wzSel.foto = cv.toDataURL('image/jpeg', .85);
  wzSel.fotoOrig = { src: c.src, z: c.z, fx: c.x / c.v, fy: c.y / c.v };
  crCorte = null; renderCorte();
}
function crFecharCorte() { crCorte = null; renderCorte(); }
function iniciarCorte() {
  const el = document.getElementById('cr-corte');
  let arrasto = null;
  el.addEventListener('pointerdown', e => {
    const vis = e.target.closest('.cr-corte-vis'); if (!vis || !crCorte) return;
    arrasto = { x: e.clientX, y: e.clientY }; vis.setPointerCapture(e.pointerId); e.preventDefault(); vis.focus();
  });
  el.addEventListener('pointermove', e => {
    if (!arrasto || !crCorte) return;
    crCorte.x += e.clientX - arrasto.x; crCorte.y += e.clientY - arrasto.y;
    arrasto = { x: e.clientX, y: e.clientY }; crCorteAjusta();
  });
  ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, () => { arrasto = null; }));
  el.addEventListener('input', e => { if (e.target.id === 'cr-zoom' && crCorte) { crCorte.z = +e.target.value || 1; crCorteAjusta(); } });
  el.addEventListener('wheel', e => {
    if (!crCorte || !e.target.closest('.cr-corte-vis')) return;
    e.preventDefault();
    crCorte.z = Math.max(1, Math.min(4, crCorte.z - Math.sign(e.deltaY) * .1));
    document.getElementById('cr-zoom').value = crCorte.z; crCorteAjusta();
  }, { passive: false });
  el.addEventListener('keydown', e => {
    if (!crCorte) return;
    if (e.key === 'Escape') { crFecharCorte(); return; }
    const d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
    if (!d || !e.target.closest('.cr-corte-vis')) return;
    e.preventDefault(); crCorte.x += d[0]; crCorte.y += d[1]; crCorteAjusta();
  });
}

function iniciarCriacao() {
  const tela = document.getElementById('tela-criacao');
  tela.addEventListener('click', e => {
    const b = e.target.closest('[data-cr]');
    if (!b || b.disabled) return;
    const a = b.dataset.cr, s = wzSel;
    if (a === 'ir') { const n = +b.dataset.n; if (crPodeIr(n)) crIrEtapa(n); }
    else if (a === 'pick') crPick(b.dataset.k, b.dataset.v);
    else if (a === 'classe') crClasse(b.dataset.v);
    else if (a === 'base') crBase(b.dataset.v);
    else if (a === 'liberar') crLiberar(b.dataset.v);
    else if (a === 'caminho') s.filtro = b.dataset.v;
    else if (a === 'rolar') crRolar(b.dataset.d);
    else if (a === 'avancar') crAvancar();
    else if (a === 'voltar') crVoltar();
    else if (a === 'aleatorio') crAleatorio();
    else if (a === 'semfoto') { s.foto = null; s.fotoOrig = null; }
    else if (a === 'ajustarFoto') { crAbrirCorte(s.fotoOrig); return; }
    else if (a === 'usarFoto') crUsarCorte();
    else if (a === 'cancelarFoto') { crFecharCorte(); return; }
    else if (a === 'cancelar') { wzSel = novaSelecao(); irPara('ficha'); return; }
    else if (a === 'criar') { if (crCriar()) return; }
    const rolar = a === 'avancar' || a === 'voltar' || a === 'ir' || a === 'aleatorio' || a === 'criar';
    renderCriacao();
    if (rolar) window.scrollTo(0, 0);
  });
  tela.addEventListener('input', e => {
    if (e.target.id !== 'cr-nome') return;
    wzSel.nome = e.target.value;
    renderRodapeCr();
    document.querySelectorAll('#cr-etapas button').forEach(bt => { bt.disabled = !crPodeIr(+bt.dataset.n); });
  });
  tela.addEventListener('change', e => { if (e.target.id === 'cr-foto') { crFoto(e.target.files[0]); e.target.value = ''; } });
  iniciarCorte();
}
