// ═══════════════════════════════════════════
// UI — FICHA (E2): faixa vital, atributos, perícias, habilidades, itens, notas.
// Reaproveita da fase 10: calcEquipBonuses, danoFormula, efeitoTxt, PERICIAS, MAHOU, EQUIPAMENTOS.
// ═══════════════════════════════════════════
const FICHA_ABAS = [['ficha', 'Ficha'], ['hab', 'Habilidades'], ['itens', 'Itens'], ['notas', 'Notas']];
// v4 (D91): Combate é item do menu (como na simulação, entre Habilidades e Itens); a tela de combate segue separada.
const NAV_ABAS = [['ficha', 'Ficha'], ['hab', 'Habilidades'], ['combate', 'Combate'], ['itens', 'Itens'], ['notas', 'Notas']];
const svgIc = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const IC = {
  ficha: svgIc('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>'),
  hab: svgIc('<circle cx="12" cy="12" r="9.5"/><path d="M12 3 17.3 19.3 3.4 9.2h17.2L6.7 19.3z"/>'),
  combate: svgIc('<path d="M5 3l11 11M19 3 8 14M14 16l4-4M10 16l-4-4M17 17l3 3M7 17l-3 3"/>'),
  itens: svgIc('<path d="M6 8h12l-1 12H7z"/><path d="M9 8a3 3 0 0 1 6 0"/>'),
  notas: svgIc('<path d="M20 4c-6 0-11 5-12 12l-2 4"/><path d="M8 16c5 0 9-3 10-8"/>'),
  lapis: svgIc('<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>'),
  mais: svgIc('<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>'),
  cadeado: svgIc('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  espada: svgIc('<path d="M19 3l-9 9M19 3h-4M19 3v4M8 14l2 2M6 12l6 6M7 17l-3 3"/>'),
  escudo: svgIc('<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z"/>'),
  frasco: svgIc('<path d="M10 3h4M10.5 3v5L6 16a3.5 3.5 0 0 0 3 5h6a3.5 3.5 0 0 0 3-5l-4.5-8V3"/><path d="M7.5 14h9"/>'),
  brilho: svgIc('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>'),
  d8: svgIc('<path d="M12 2.5l8.5 9.5-8.5 9.5L3.5 12z"/><path d="M3.5 12h17M12 2.5 8.6 12 12 21.5 15.4 12z"/>'),
};
// Roda dos caminhos: ângulo de cada caminho (graus, 0 = topo, sentido horário) e verbo de cada um.
const RODA_ANG = { chama: 0, mares: 72, raiz: 144, sopro: 216, veu: 288 };
const DADO_ATRIBUTO = 4;   // E10 (autor): teste de atributo = sempre 1d4 + atributo (perícia segue 1d8)
const DADO_VONTADE = 4;    // passagem (protótipo aprovado): Vontade rola 1d4 + VONT
const PENTA_POS = {        // posições do protótipo (caixa 300×260)
  chama: [115, 0], mares: [230, 84], raiz: [186, 214], sopro: [44, 214], veu: [0, 84],
};
let fichaAba = 'ficha';
let fichaLadoAba = 'hab';   // E4: aba da coluna direita na Ficha larga (≥ 1024px)
let fichaUi = { caminho: 'todos', editando: false, roll: null, folha: null, entrada: '', item: -1, renomeando: null, mais: false, idAba: 'id', idChip: null, giro: 0, gav: false, itemRen: null };
let persConfirma = null;   // E20: nome com a confirmação de exclusão aberta na folha Personagens
let notasTimer = null;
// E11 (autor): subir de nível = +3 raça +4 classe +1d4 rolado pelo jogador; nível máximo 5.
const NIVEL_MAX = 5;

const dN = n => 1 + Math.floor(Math.random() * n);

// ── Cálculos de apoio ──
// E14 (D78): recarga em rodadas — dados.js segue com "3 turnos" (teste_e0 compara com a fase 10); a troca é só na exibição.
function recargaRodadas(t) { return String(t || '').replace(/turno(s?)/g, 'rodada$1'); }
// E15 (P2 passo 3; D64 Q4, D68, D70, D84): exibição do efeito em rodadas. dados.js intacto (textos novos: P5).
function efeitoRodadas(t) {
  return String(t || '')
    .replace(/\(1 turno( cada)?\)/g, '(1d4 rodadas$1)')
    .replace(/por 1 turno/g, 'por 1d4 rodadas')
    .replace(/(`[a-z_]+`) (neste turno|até o início do próximo turno|até o próximo turno|no próximo turno)/g, '$1 (1d4 rodadas)')
    .replace(/neste ataque/g, 'no próximo ataque')
    .replace(/duração 2 turnos/g, 'duração 1d4 rodadas')
    .replace(/duram 1d4\+1/g, 'duram 1d4 rodadas')
    .replace(/Dura até fim do próximo turno/g, 'Dura 1d4 rodadas');
}
function hpMaxFicha() { return currentChar.hpMax + calcEquipBonuses().hp; }
function slotsTotal() { return (currentChar.attrs.FOR || 0) * 3; }
function slotsUsados() {
  return inventario.reduce((s, it) => s + (it && EQUIPAMENTOS[it.itemKey] ? EQUIPAMENTOS[it.itemKey].slots : 0), 0);
}
function bonusItem(eq) {
  const b = [];
  if (eq.dano) b.push(`+${eq.dano} dano`);
  if (eq.defesa) b.push(`+${eq.defesa} Defesa`);
  if (eq.hp) b.push(`+${eq.hp} vida`);
  if (eq.ataque) b.push(`+${eq.ataque} ataque`);
  if (eq.consumivel) b.push('cura 1d4 + VIG');
  return b.join(', ');
}
// R4: habilidades travadas enquanto houver combate em andamento deste personagem.
function emCombateAtivo() {
  if (!currentChar) return false;
  if (turnoState && turnoState.nomePersonagem === currentChar.nome) return true;
  try {
    const s = JSON.parse(localStorage.getItem(TURNO_STORAGE_KEY));
    return !!(s && s.nomePersonagem === currentChar.nome);
  } catch (e) { return false; }
}
function arvoreClasse() { return arvoreDe(currentChar.cId); }
// E6b: árvore ordenada por caminho de origem (Chama, Marés, Raiz, Sopro, Véu): base e depois os
// aprimoramentos que saem dela. No vault, os "X para Chama" vêm no bloco da Chama; aqui vão para o caminho X.
function arvoreDe(cId) {
  const ordem = Object.keys(CAMINHOS), pos = k => ordem.indexOf(k);
  return MAHOU.filter(h => h.classe === cId).sort((a, b) =>
    pos(a.caminho) - pos(b.caminho) || (a.tipo === 'base' ? -1 : b.tipo === 'base' ? 1 : 0)
    || pos(a.transicao ? a.transicao.para : a.caminho) - pos(b.transicao ? b.transicao.para : b.caminho));
}
function baseDe(h, arv) {
  return arv.find(b => b.tipo === 'base' && (h.prereq ? b.nome === h.prereq : b.caminho === h.caminho));
}
function tipoHab(h) {
  return h.transicao ? `${CAMINHOS[h.transicao.de].nome} para ${CAMINHOS[h.transicao.para].nome}` : `Base de ${CAMINHOS[h.caminho].nome}`;
}
function metaHab(h) {
  const dano = h.formula ? `Dano ${danoFormula(currentChar.cId, currentChar.attrs)}, ação` : 'Sem dano, ação livre';
  return `${dano}. Alvo: ${h.alvo}. Recarga ${recargaRodadas(h.recarga)}.`;
}

// ── Rolagens ──
// ── Subir de nível (E11) ──
function ganhoFixoNivel() { return (RACAS[currentChar.rId].hpNivel || 0) + HP_CLASSE_NIVEL; }
// Ficha ao lado do combate (≥1024) é desenhada antes de a sessão começar: a tela atual também conta.
function emCombateOuTela() { return emCombateAtivo() || telaAtual === 'combate'; }
function podeSubir() { return currentChar.nivel < NIVEL_MAX && !emCombateOuTela() && temCaminhos(currentChar); }   // D92: desperte antes de subir
function rolarDadoNivel() {
  if (currentChar.dadoNivel || !podeSubir()) return;      // R6: rola uma vez (fica salvo até confirmar)
  currentChar.dadoNivel = dN(4);
  dadoPop({ rotulo: `Vida do nível ${currentChar.nivel + 1}`, face: currentChar.dadoNivel,
    bonus: [['raça', RACAS[currentChar.rId].hpNivel || 0], ['classe', HP_CLASSE_NIVEL]] });
  salvarPersonagem(); renderFolhaFicha();
}
function confirmarNivel() {
  const ch = currentChar, d = ch.dadoNivel;
  if (!d || !podeSubir()) return;
  const novos = (fichaUi.camNovo || []).filter(c => !caminhosLiberados(ch).includes(c));
  if (novos.length !== caminhosPendentes(ch, ch.nivel + 1)) return;   // D90: falta escolher o caminho novo
  const ganho = ganhoFixoNivel() + d, soma = CLASSES[ch.cId].somaNivel;
  ch.nivel += 1;
  Object.keys(soma).forEach(k => { ch.attrs[k] += soma[k]; });     // REG-PROG-ATR
  ch.hpMax += ganho; currentHp += ganho;
  ch.vontMax = calcVontMax(ch.nivel); currentVont += 1;
  ch.pontosCaminho = pontosCaminhoDe(ch.nivel);
  ch.caminhosLib = [...caminhosLiberados(ch), ...novos];      // D90: caminho(s) novo(s) escolhido(s) no popup
  fichaUi.camNovo = [];
  ch.dadosVida = (ch.dadosVida || []).concat(d);
  delete ch.dadoNivel;
  salvarPersonagem();
  fichaUi.folha = null; fichaUi.editando = true; fichaUi.gav = true; fichaUi.caminho = 'todos';
  if (layoutAtual() === 'ficha2') fichaLadoAba = 'hab'; else fichaAba = 'hab';
  renderFicha(); window.scrollTo(0, 0);
  showToast(`Nível ${ch.nivel}. Escolha 2 habilidades.`);
}
// D90: botões de caminho (ainda não liberados). acao: 'camNovo' (popup de nível) ou 'liberar' (Editar, ficha antiga).
function htmlEscolhaCaminho(ch, qtd, sel, acao) {
  const lib = caminhosLiberados(ch);
  return `<div class="fc-niv-l"><strong>Caminho novo</strong><span class="suave">Escolha ${qtd === 1 ? '1 caminho' : qtd + ' caminhos'} para liberar.</span>
    <div class="fc-duas">${Object.keys(CAMINHOS).filter(c => !lib.includes(c)).map(c => {
      const on = sel.includes(c);
      return `<button type="button" class="btn${on ? ' btn-cheio' : ''}" data-f="${acao}" data-v="${c}" aria-pressed="${on}">${esc(nomeCaminho(c))}</button>`;
    }).join('')}</div></div>`;
}
function htmlFolhaNivel() {
  const ch = currentChar, n = ch.nivel, d = ch.dadoNivel, fixo = ganhoFixoNivel();
  const atk = Object.entries(CLASSES[ch.cId].somaNivel).map(([k, v]) => `+${v} ${k}`).join(', ');
  const vida = d
    ? `<span class="num fc-niv-v">+${fixo + d}</span><span class="suave num">${RACAS[ch.rId].hpNivel} raça + ${HP_CLASSE_NIVEL} classe + 1d4[${d}]. Vida máxima ${ch.hpMax} → ${ch.hpMax + fixo + d}.</span>`
    : `<span class="suave num">${RACAS[ch.rId].hpNivel} raça + ${HP_CLASSE_NIVEL} classe + 1d4.</span>
       <button type="button" class="btn btn-cheio fc-niv-rolar" data-f="rolarNivel">Rolar 1d4 de vida</button>`;
  const pend = caminhosPendentes(ch, n + 1), sel = (fichaUi.camNovo || []).filter(c => !caminhosLiberados(ch).includes(c));
  const camOk = sel.length === pend;
  return `<span class="num suave">Nível ${n} → ${n + 1}</span>
    <div class="fc-niv"><div class="fc-niv-l"><strong>Vida</strong>${vida}</div>
      <div class="fc-niv-l"><strong>Atributo de ataque</strong><span class="num">${esc(atk)}</span></div>
      <div class="fc-niv-l"><strong>Vontade máxima</strong><span class="num">${ch.vontMax} → ${calcVontMax(n + 1)}</span></div>
      <div class="fc-niv-l"><strong>Pontos de caminho</strong><span class="num">${ch.pontosCaminho} → ${pontosCaminhoDe(n + 1)}. Escolha 2 habilidades.</span></div>
      ${pend ? htmlEscolhaCaminho(ch, pend, sel, 'camNovo') : ''}</div>
    <button type="button" class="fc-ap cura" data-f="confirmarNivel" ${d && camOk ? '' : 'disabled'}>${!d ? 'Role o dado de vida' : camOk ? `Confirmar nível ${n + 1}` : 'Escolha o caminho novo'}</button>`;
}
function rolarFicha(rotulo, dado, bonus, det, tipo) {
  const r = dN(dado), total = r + bonus;
  const nat = tipo === 'livre' ? '' : dado === 8 && r === 8 ? '8 natural: sucesso automático.' : (tipo === 'attr' && dado === 4 && r === 4 ? '4 natural: sucesso automático (D89).' : '');  // D89
  const partes = [`1d${dado}[${r}]`].concat(det || [`${bonus}`]);
  let txt = `${rotulo}: ${partes.join(' + ')} = ${total}`;
  if (nat) txt += '. ' + nat;
  fichaUi.roll = { total: String(total), txt, repetir: { rotulo, dado, bonus, det, tipo } };
  dadoPop({ rotulo, lados: dado, face: r, bonus: dpPartes(det || [`${bonus}`]), total,
    nota: nat });
  renderRolagemFicha();
}
function rolarAtaqueFicha() {
  const a = currentChar.c.atkAttr, v = attrEfetivo(a), eq = calcEquipBonuses();
  const det = [`${a} ${v}`]; if (eq.ataque) det.push(`equipamento ${eq.ataque}`);
  rolarComEfeitos(`Ataque ${a}`, 4, v + eq.ataque, det, 'ataque', a);
}
// E6: soma os efeitos ativos (e consome os de "próximo"); "Rolar de novo" não reaplica.
function rolarComEfeitos(rotulo, dado, bonus, det, tipo, attr) {
  const m = modsRolagem(tipo, attr);
  if (m.det.length) salvarEfeitos();
  rolarFicha(rotulo, dado, bonus + m.soma, det.concat(m.det.map(x => x.replace(/^\+ /, ''))), tipo);
  if (fichaUi.roll) { fichaUi.roll.repetir = { rotulo, dado, bonus, det, tipo }; fichaUi.roll.txt = fichaUi.roll.txt.replace(/ \+ −/g, ' −'); }
  renderFicha();
}
function perVal(p) { return Math.floor((attrEfetivo(p.a) + attrEfetivo(p.b)) / 2); }

// ── Vida e moedas (teclado) ──
function aplicarTeclado(acao) {
  const n = parseInt(fichaUi.entrada, 10) || 0;
  const max = hpMaxFicha();
  let total, txt;
  if (acao === 'dano') {
    let perda = n;
    const notas = [];
    if (n > 0 && temCond('absorcao_total')) {
      tirarCond('absorcao_total'); perda = 0; notas.push('Absorção Total anulou o dano');
    } else if (n > 0 && temCond('reducao_dano')) {
      const r = dN(4); tirarCond('reducao_dano'); perda = Math.max(0, n - r);
      dadoPop({ rotulo: 'Redução de Dano', face: r, nota: `Absorveu ${n - perda} de ${n}. Você perde ${perda}.` });
      notas.push(`Redução de Dano 1d4[${r}] absorveu ${n - perda}`);
    }
    currentHp = Math.max(0, currentHp - perda);
    total = '−' + perda;
    txt = `Dano recebido${notas.length ? '. ' + notas.join('. ') : ''}. Vida ${currentHp}/${max}`;
    if (currentHp === 0) txt += '. Vida 0: entre em combate para a queda.';
  } else if (acao === 'cura') {
    currentHp = Math.min(max, currentHp + n);
    total = '+' + n; txt = `Cura aplicada. Vida ${currentHp}/${max}`;
  } else {
    const ganho = acao === 'ganhar';
    moedas = Math.max(0, moedas + (ganho ? n : -n));
    total = (ganho ? '+' : '−') + n; txt = `Moedas: ${moedas}`;
  }
  fichaUi.folha = null; fichaUi.roll = { total, txt };
  salvarEfeitos();
  renderFicha();
}

// ── Habilidades ──
function alternarNo(id) {
  if (emCombateAtivo()) return;
  if (!Array.isArray(currentChar.caminhosLib)) currentChar.caminhosLib = [...caminhosLiberados(currentChar)];   // D90: ficha antiga fixa os liberados
  currentChar.caminhos = alternarNoLista([...(currentChar.caminhos || [])], id, arvoreClasse(), currentChar.pontosCaminho, currentChar.caminhosLib);
  salvarPersonagem();
  renderFicha();
}

// ── Itens ──
function adicionarItem(key) {
  const eq = EQUIPAMENTOS[key];
  if (!eq || slotsUsados() + eq.slots > slotsTotal()) return;
  const i = inventario.indexOf(null);
  const antes = hpMaxFicha();
  if (i >= 0) inventario[i] = { itemKey: key }; else inventario.push({ itemKey: key });
  currentHp += Math.max(0, hpMaxFicha() - antes);   // E6: vida extra do item entra na vida atual
  fichaUi.folha = null; fichaUi.roll = null;
  salvarPersonagem(); renderFicha(); showToast(`${eq.nome} adicionado.`);
}
function removerItem(i) {
  const it = inventario[i]; if (!it) return;
  inventario[i] = null; fichaUi.folha = null; fichaUi.roll = null;
  currentHp = Math.min(currentHp, hpMaxFicha());
  salvarPersonagem(); renderFicha(); showToast(`${EQUIPAMENTOS[it.itemKey].nome} removido.`);
}
function usarConsumivelFicha(i) {
  const it = inventario[i]; if (!it || !EQUIPAMENTOS[it.itemKey].consumivel) return;
  const vig = currentChar.attrs.VIG, r = dN(4), cura = r + vig, max = hpMaxFicha();
  currentHp = Math.min(max, currentHp + cura);
  inventario[i] = null; fichaUi.folha = null;
  dadoPop({ rotulo: EQUIPAMENTOS[it.itemKey].nome, face: r, bonus: [['VIG', vig]], nota: `Vida ${currentHp}/${max}.` });
  fichaUi.roll = { total: '+' + cura, txt: `${EQUIPAMENTOS[it.itemKey].nome}: 1d4[${r}] + VIG ${vig} = ${cura}. Vida ${currentHp}/${max}` };
  salvarPersonagem(); renderFicha();
}

// ── Eventos ──
function iniciarFicha() {
  const tela = document.getElementById('tela-ficha');
  tela.addEventListener('click', cliqueFicha);
  tela.addEventListener('input', e => {
    if (e.target.id !== 'fc-notas') return;
    notasTexto = e.target.value;
    clearTimeout(notasTimer);
    notasTimer = setTimeout(salvarPersonagem, 400);
  });
  // Gaveta de habilidades (arrastar) e Enter/Esc nos campos de nome
  tela.addEventListener('pointerdown', gavInicia);
  tela.addEventListener('pointermove', gavMove);
  tela.addEventListener('pointerup', gavSolta);
  tela.addEventListener('pointercancel', gavSolta);
  tela.addEventListener('keydown', e => {
    const i = e.target.closest && e.target.closest('input.fc-ren'); if (!i) return;
    if (e.key === 'Enter') { const m = i.id.match(/^(hab|item)-nome-(.+)$/); if (m) { if (m[1] === 'hab') salvarNomeHab(m[2], i.value); else salvarNomeItem(+m[2], i.value); } }
    if (e.key === 'Escape') { fichaUi.renomeando = null; fichaUi.itemRen = null; renderFicha(); }
  });
  // Menu inferior da tela de combate: outra aba da ficha sem encerrar o combate
  document.getElementById('combate-nav').addEventListener('click', e => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    if (b.dataset.f === 'aba') irAbaFicha(b.dataset.v);
  });
}

function cliqueFicha(e) {
  const b = e.target.closest('[data-f]');
  if (fichaUi.mais && !(b && b.dataset.f === 'mais') && !e.target.closest('.mais-menu')) { fichaUi.mais = false; if (!b || b.disabled) { renderFicha(); return; } }
  if (!b || b.disabled) return;
  const v = b.dataset.v || b.dataset.h;   // E21: data-h = id de habilidade (sem colidir com data-v dos testes)
  switch (b.dataset.f) {
    case 'aba':
      if (layoutAtual() === 'ficha2') { fichaLadoAba = v; fichaUi.editando = false; fichaUi.gav = false; renderFicha(); return; }
      fichaAba = v; fichaUi.editando = false; fichaUi.gav = false; renderFicha(); window.scrollTo(0, 0);
      document.getElementById('tela-ficha').scrollTop = 0; return;
    case 'combate': fichaUi.editando = false; fichaUi.roll = null; fichaUi.mais = false; irPara('combate'); return;
    case 'mais': fichaUi.mais = !fichaUi.mais; renderFicha(); { const m = document.querySelector('.mais-menu button:not([disabled])'); if (fichaUi.mais && m) m.focus(); else if (!fichaUi.mais) { const x = document.getElementById('btn-mais'); if (x) x.focus(); } } return;
    case 'personagens': fichaUi.mais = false; renderFicha(); abrirPersonagens(); return;
    case 'idAba': fichaUi.idAba = v; fichaUi.idChip = null; renderFicha(); return;
    case 'idChip': fichaUi.idChip = fichaUi.idChip === +v ? null : +v; renderFicha(); return;
    case 'gaveta': fichaUi.gav = !fichaUi.gav; { const g = document.getElementById('gaveta'); if (g) g.classList.toggle('alta', fichaUi.gav); b.setAttribute('aria-expanded', String(fichaUi.gav)); } return;
    case 'renomearItem': fichaUi.itemRen = +v; renderFicha(); { const i = document.getElementById('item-nome-' + v); if (i) { i.focus(); i.select(); } } return;
    case 'cancelarItem': fichaUi.itemRen = null; renderFicha(); return;
    case 'salvarItem': salvarNomeItem(+v, (document.getElementById('item-nome-' + v) || {}).value); return;
    case 'restaurarItem': salvarNomeItem(+v, ''); return;
    case 'attr': { const a = attrEfetivo(v); rolarComEfeitos(v, DADO_ATRIBUTO, a, [`${v} ${a}`], 'attr', v); return; }
    case 'atk': rolarAtaqueFicha(); return;
    case 'dadoLivre': { const d = +v === 8 ? 8 : 4; rolarFicha(`Dado d${d}`, d, 0, [], 'livre'); return; }
    case 'despertar': abrirDespertar(); return;
    case 'vont': { const a = attrEfetivo('VONT'); rolarComEfeitos('Vontade', DADO_VONTADE, a, [`VONT ${a}`], 'attr', 'VONT'); return; }
    case 'per': { const p = PERICIAS[+v], val = perVal(p);
      rolarComEfeitos(p.nome, 8, val, [`${val}`], 'pericia'); return; }
    case 'denovo': { const r = fichaUi.roll && fichaUi.roll.repetir; if (r) rolarFicha(r.rotulo, r.dado, r.bonus, r.det, r.tipo); return; }
    case 'fecharRoll': fichaUi.roll = null; renderRolagemFicha(); return;
    case 'caminho': selecionarCaminho(v); return;
    case 'editar': if (!emCombateAtivo()) { fichaUi.editando = !fichaUi.editando; fichaUi.gav = fichaUi.editando; renderFicha(); } return;
    case 'no': alternarNo(v); return;
    case 'liberar': {   // D90/Q2: fora de combate, troca os caminhos liberados (limite do nível); tirar um caminho tira os nós dele
      if (emCombateAtivo() || !Object.keys(CAMINHOS).includes(v)) return;
      const lib = caminhosLiberados(currentChar);
      if (v === currentChar.camFixo) { showToast('Caminho de vínculo: fica para sempre.'); return; }   // D92
      if (lib.includes(v)) {
        currentChar.caminhosLib = lib.filter(c => c !== v);
        currentChar.caminhos = (currentChar.caminhos || []).filter(id => (MAHOU.find(h => h.id === id) || {}).caminho !== v);
        if (fichaUi.caminho === v) fichaUi.caminho = 'todos';
      } else if (lib.length < limiteCaminhos(currentChar.nivel)) currentChar.caminhosLib = [...lib, v];
      else return;
      salvarPersonagem(); renderFicha(); return;
    }
    case 'renomear': fichaUi.renomeando = v; renderFicha(); { const i = document.getElementById('hab-nome-' + v); if (i) { i.focus(); i.select(); } } return;
    case 'cancelarNome': fichaUi.renomeando = null; renderFicha(); return;
    case 'salvarNome': salvarNomeHab(v, (document.getElementById('hab-nome-' + v) || {}).value); return;
    case 'restaurarNome': salvarNomeHab(v, ''); return;
    case 'vida': fichaUi.folha = 'vida'; fichaUi.entrada = ''; renderFolhaFicha(); return;
    case 'moedas': fichaUi.folha = 'moedas'; fichaUi.entrada = ''; renderFolhaFicha(); return;
    case 'item': fichaUi.folha = 'item'; fichaUi.item = +v; renderFolhaFicha(); return;
    case 'addItem': fichaUi.folha = 'add'; renderFolhaFicha(); return;
    case 'nivel': if (podeSubir()) { fichaUi.mais = false; fichaUi.folha = 'nivel'; fichaUi.camNovo = []; renderFicha(); } return;
  }
}

function cliqueFolhaFicha(e) {
  const f = document.getElementById('folhas');
  const fechar = () => { fichaUi.folha = null; f.innerHTML = ''; };
  if (e.target.classList.contains('folha-fundo')) { fechar(); return; }
  const b = e.target.closest('[data-f]');
  if (!b || b.disabled) return;
  const v = b.dataset.v;
  switch (b.dataset.f) {
    case 'fechar': fechar(); return;
    case 'tecla':
      if (v === 'Apagar') fichaUi.entrada = fichaUi.entrada.slice(0, -1);
      else if (v === 'Limpar') fichaUi.entrada = '';
      else fichaUi.entrada = (fichaUi.entrada + v).replace(/^0+(?=\d)/, '').slice(0, 3);
      document.getElementById('fc-entrada').textContent = fichaUi.entrada || '0';
      return;
    case 'aplicar': aplicarTeclado(v); return;
    case 'add': adicionarItem(v); return;
    case 'remover': removerItem(fichaUi.item); return;
    case 'usar': usarConsumivelFicha(fichaUi.item); return;
    case 'rolarNivel': rolarDadoNivel(); return;
    case 'camNovo': {   // D90: escolhe o caminho novo (no máx. o que falta)
      const pend = caminhosPendentes(currentChar, currentChar.nivel + 1), at = fichaUi.camNovo || [];
      fichaUi.camNovo = at.includes(v) ? at.filter(c => c !== v) : at.length < pend ? [...at, v] : at;
      renderFolhaFicha(); return;
    }
    case 'confirmarNivel': confirmarNivel(); return;
    case 'despFixo': { const d = fichaUi.desp; if (!d) return;
      if (d.fixo !== v) { d.fixo = v; d.outros = d.outros.filter(c => c !== v); d.traco = (TRACOS_CAM[v] || [''])[0]; }
      renderFolhaFicha(); return; }
    case 'despMarca': { const d = fichaUi.desp; if (!d || !d.fixo) return; d.traco = (TRACOS_CAM[d.fixo] || [])[+v] || d.traco; renderFolhaFicha(); return; }
    case 'despOutro': { const d = fichaUi.desp, lim = limiteCaminhos(currentChar.nivel) - 1; if (!d) return;
      d.outros = d.outros.includes(v) ? d.outros.filter(c => c !== v) : d.outros.length < lim ? [...d.outros, v] : d.outros;
      renderFolhaFicha(); return; }
    case 'despConfirmar': confirmarDespertar(); return;
  }
}

// ── Render ──
function renderFicha() {
  const lado = document.getElementById('ficha-lado-corpo'), duas = layoutAtual() === 'ficha2', gl0 = document.getElementById('gavLista');
  const gavScroll = gl0 ? gl0.scrollTop : 0;
  const abas = { ficha: htmlAbaFicha, hab: htmlAbaHab, itens: htmlAbaItens, notas: htmlAbaNotas };
  // E4: na Ficha larga, a aba Ficha fica à esquerda e Habilidades, Itens e Notas em abas à direita.
  const aba = duas ? 'ficha' : fichaAba;
  document.getElementById('ficha-nav').innerHTML = duas ? '' : htmlNavFicha(NAV_ABAS, fichaAba, true);
  document.getElementById('ficha-lado-nav').innerHTML = duas ? htmlNavFicha([['hab', 'Habilidades'], ['combate', 'Combate'], ['itens', 'Itens'], ['notas', 'Notas']], fichaLadoAba, true) : '';
  const corpo = document.getElementById('ficha-corpo');
  corpo.classList.toggle('so-hab', aba === 'hab');
  corpo.innerHTML = abas[aba]();
  lado.innerHTML = duas ? abas[fichaLadoAba]() : '';
  document.getElementById('ficha-lado').classList.toggle('so-hab', duas && fichaLadoAba === 'hab');
  if (aba === 'notas' || (duas && fichaLadoAba === 'notas')) document.getElementById('fc-notas').value = notasTexto;
  const gl = document.getElementById('gavLista'); if (gl && gavScroll) gl.scrollTop = gavScroll;
  aplicarTema(document.documentElement.dataset.tema);
  renderRolagemFicha();
  renderFolhaFicha();
}

// ── v4: perfil, vitais, atributos e perícias ──
const PERFIL_ROT = ['Raça', 'Ofício', 'Origem', 'Fase', 'Lealdade'];
// Chips do Perfil: [rótulo, valor, frase]. Frases vêm de dados.js (narrativa); a do Ofício, do que a ficha já mostra na criação.
function perfilChips(ch) {
  const r = RACAS[ch.rId] || ch.r || {}, c = CLASSES[ch.cId] || ch.c || {}, h = HISTORICOS[ch.hId] || ch.h || {};
  const i = IDADES[ch.idadeId] || ch.idade || {}, a = ASSOCIACOES[ch.assocId && ASSOCIACOES[ch.assocId] ? ch.assocId : 'none'];
  return [
    ['Raça', r.nome || '—', r.narrativa || ''],
    ['Ofício', c.nome || '—', c.atkAttr ? `Ataca com ${c.atkAttr}, Defesa ${c.defBase}.` : ''],
    ['Origem', h.nome || '—', h.narrativa || h.desc || ''],
    ['Fase', i.nome || '—', i.narrativa || ''],
    ['Lealdade', a.nome, a.narrativa || ''],
  ].concat(ch.camFixo && CAMINHOS[ch.camFixo] ? [['Vínculo', nomeCaminho(ch.camFixo), ch.traco ? `Marca: ${ch.traco}.` : 'Caminho para sempre.']] : []);   // D92
}
function htmlPerfil() {
  const ch = currentChar, ab = fichaUi.idAba, aberto = fichaUi.idChip;
  const chips = perfilChips(ch);
  const ids = ab === 'id'
    ? `<div class="ids">${chips.map(([r, v], i) => `<button type="button" class="id" data-f="idChip" data-v="${i}" aria-expanded="${aberto === i}"><small>${r}</small>${esc(v)}</button>`).join('')}</div>
       ${aberto != null && chips[aberto] ? `<p class="id-txt" role="status">${esc(chips[aberto][2])}</p>` : ''}`
    : `<div class="cronica">${(currentChar.rId ? crCronicaDe(ch) : []).map(t => `<p>${esc(t)}</p>`).join('')}</div>`;
  const nv = ch.nivel, max = nv >= NIVEL_MAX, comb = emCombateOuTela();
  const semCam = !temCaminhos(ch);
  const subir = max ? 'Nível máximo' : comb ? 'Em combate: depois' : semCam ? 'Desperte um caminho antes' : `${nv} → ${nv + 1}`;
  const menu = fichaUi.mais ? `<div class="mais-menu" role="menu">
      <button type="button" role="menuitem" data-f="nivel" ${max || comb || semCam ? 'disabled' : ''}>Subir de nível <small>${subir}</small></button>
      <button type="button" role="menuitem" id="btn-personagens" data-f="personagens">Personagens</button></div>` : '';
  const av = currentPhotoDataUrl ? `<img src="${currentPhotoDataUrl}" alt="">` : esc(ch.nome[0] || '?');
  return `<section class="perfil-card" aria-label="Perfil">
    <header class="cab">
      <div class="selo avatar" id="ficha-avatar" aria-hidden="true">${av}</div>
      <div class="cab-nome"><h1 id="ficha-nome">${esc(ch.nome)}</h1><span id="ficha-linha">${esc(linhaPersonagem(ch))}</span></div>
      <button type="button" class="ic-btn btn-tema" data-acao="tema" aria-label="Alternar modo noite"></button>
      <button type="button" class="ic-btn" id="btn-mais" data-f="mais" aria-label="Mais opções" aria-haspopup="menu" aria-expanded="${fichaUi.mais}">${IC.mais}</button>
    </header>
    ${menu}
    <div class="id-seg" role="group" aria-label="Identificação">
      <button type="button" data-f="idAba" data-v="id" aria-pressed="${ab === 'id'}">Identidade</button>
      <button type="button" data-f="idAba" data-v="cron" aria-pressed="${ab === 'cron'}">Crônica</button>
    </div>
    ${ids}</section>`;
}

function htmlVital() {
  const max = hpMaxFicha(), a = currentChar.c.atkAttr, eq = calcEquipBonuses();
  const atk = attrEfetivo(a) + eq.ataque, vont = attrEfetivo('VONT'), def = defesaEfetiva();
  const cls = currentHp <= 0 ? 'zero' : (currentHp <= max * 0.4 ? 'baixa' : '');
  const pct = Math.round(Math.max(0, Math.min(1, currentHp / max)) * 100);
  return `<button type="button" class="fc-v fc-vida ${cls}" style="--pct:${pct}%" data-f="vida" aria-label="Vida ${currentHp} de ${max}. Tocar para dano ou cura">
      <span class="num fc-v-n">${currentHp}<span>/${max}</span></span><span class="fc-v-r">Vida</span></button>
    <button type="button" class="fc-v fc-atk" data-f="atk" aria-label="Rolar ataque, 1d4 mais ${a} ${atk}">
      <span class="num fc-v-n">${atk}</span><span class="fc-v-r">Ataque ${a}</span></button>
    <button type="button" class="fc-v fc-vont" data-f="vont" aria-label="Rolar Vontade, 1d${DADO_VONTADE} mais VONT ${vont}">
      <span class="num fc-v-n">${vont}</span><span class="fc-v-r">Vontade</span></button>
    <div class="fc-v fc-def" role="status" aria-label="Defesa ${def.total}${def.notas.length ? ', ' + def.notas.join(', ') : ''}">
      <span class="num fc-v-n">${def.total}</span><span class="fc-v-r">Defesa</span></div>`;
}

function htmlAbaFicha() {
  const A = {}, atk = currentChar.c.atkAttr;
  ATTRS.forEach(k => { A[k] = attrEfetivo(k); });
  const grade = `<div class="fc-attrs" role="group" aria-label="Atributos">${ATTRS.map(k =>
    `<button type="button" class="fc-attr${k === atk ? ' atk' : ''}" data-f="attr" data-v="${k}" aria-label="Rolar ${k}, 1d${DADO_ATRIBUTO} mais ${A[k]}">
      <span class="fc-attr-k">${k}</span><span class="num fc-attr-v">${A[k]}</span>
      ${notaAttr(k).length ? `<span class="fc-attr-ef num">${esc(notaAttr(k).join(', '))}</span>` : ''}
      ${k === atk ? '<span class="fc-attr-tag">Ataque</span>' : ''}</button>`).join('')}</div>`;
  // Perícias: as de maior valor primeiro e em destaque; o box inteiro rola.
  const vals = PERICIAS.map(perVal), mx = Math.max(...vals), mn = Math.min(...vals);
  const ord = PERICIAS.map((p, i) => ({ p, i, v: vals[i], forte: mx > mn && vals[i] === mx })).sort((a, b) => b.v - a.v || a.i - b.i);
  const per = o => `<button type="button" class="fc-per${o.forte ? ' forte' : ''}" data-f="per" data-v="${o.i}" title="${esc(o.p.ex)}" aria-label="Rolar ${esc(o.p.nome)}, 1d8 mais ${o.v}">
      <span class="fc-per-n">${esc(o.p.nome)}</span><span class="num fc-per-v">+${o.v}</span>${o.forte ? IC.d8 : ''}</button>`;
  // E6: efeitos ativos visíveis na ficha (os de combate e os que sobraram dele).
  const efs = condsAtivas().filter(condValendo).map(c => nomeCond(c.id) + (c.val != null ? ` ${COND_VALOR.includes(c.id) && DEBUFFS[c.id] ? '−' : '+'}${c.val}` : '')
    + (DUR_ATE_USAR.includes(c.id) ? ' (próximo uso)' : ''));
  const efHtml = efs.length ? `<section class="fc-sec fc-efeitos" role="status"><h2 class="fc-h2 sec-tit"><i></i>Efeitos em você</h2>
      <p class="num fc-p">${esc(efs.join(' · '))}</p></section>` : '';
  const vital = layoutAtual() === 'duplo' ? '' : `<div class="fc-vital" id="ficha-vital" role="group" aria-label="Vitais">${htmlVital()}</div>`;
  // Dados livres (autor, 27/11): 1d4 e 1d8 sem bônus, discretos, acima das perícias.
  const livres = `<div class="fc-livres" role="group" aria-label="Dados livres">${[4, 8].map(d =>
    `<button type="button" class="fc-livre" data-f="dadoLivre" data-v="${d}" aria-label="Rolar 1d${d} sem bônus">d${d}</button>`).join('')}</div>`;
  return `${htmlPerfil()}${vital}${htmlBtnDespertar()}${grade}${efHtml}${livres}
    <section class="fc-sec" aria-label="Perícias"><h2 class="fc-h2 sec-tit"><i></i>Perícias</h2>
      <div class="fc-pers fc-pers-fortes">${ord.filter(o => o.forte).map(per).join('')}</div>
      <div class="fc-pers">${ord.filter(o => !o.forte).map(per).join('')}</div>
      <p class="nota fc-p">Toque rola 1d8 + o valor. Só fora de combate. Atributos rolam 1d${DADO_ATRIBUTO} + o valor.</p></section>`;
}

// Pentagrama de filtro e lista de nós: usados na ficha (Editar) e na criação (Ofício).
// attr: nome do atributo de ação ('data-f' na ficha, 'data-cr' na criação).
function htmlPentaCaminhos(atual, attr) {
  const botoes = Object.keys(PENTA_POS).map(id => {
    const [x, y] = PENTA_POS[id], on = atual === id;
    return `<button type="button" class="fc-cam${on ? ' on' : ''}" style="left:${x + 35}px;top:${y + 22}px;--c:var(--${id})" ${attr}="caminho" data-v="${id}" aria-pressed="${on}" title="${nomeCaminho(id)}"><svg class="fc-cam-i" aria-hidden="true" viewBox="0 0 24 24"><use href="#cam-${id}"/></svg><span>${CAMINHOS[id].nome}</span></button>`;
  }).join('');
  const todos = atual === 'todos';
  return `<div class="fc-penta">
      <svg aria-hidden="true" width="300" height="260" viewBox="0 0 300 260">
        <polygon points="150,22 268,108 223,238 77,238 32,108" fill="none" stroke="var(--linha)" stroke-width="1.5"/>
        <polyline points="150,22 223,238 32,108 268,108 77,238 150,22" fill="none" stroke="var(--linha-fraca)" stroke-width="1"/></svg>
      ${botoes}<button type="button" class="fc-cam fc-todos${todos ? ' on' : ''}" style="left:150px;top:134px;--c:var(--tinta)" ${attr}="caminho" data-v="todos" aria-pressed="${todos}">Todos</button></div>`;
}
// nos: nós a mostrar (já filtrados); arv: árvore inteira da classe; sel: ids escolhidos; pts: pontos; acao: atributo do botão.
// E21: opts.efeito → mostra o efeito de cada nó (passo 23, criação); opts.ch → nomes do personagem (passo 25).
function htmlListaNos(nos, arv, sel, pts, acao, opts) {
  const o = opts || {}, varios = new Set(nos.map(h => h.caminho)).size > 1;
  return `<div class="fc-nos">${nos.map((h, i) => {
    const cab = varios && (i === 0 || nos[i - 1].caminho !== h.caminho)
      ? `<h3 class="fc-nos-cam" style="--c:var(--${h.caminho})">${nomeCaminho(h.caminho)}</h3>` : '';
    const on = sel.includes(h.id), base = h.tipo === 'base' ? null : baseDe(h, arv);
    const trav = !!base && !sel.includes(base.id), cheio = !on && sel.length >= pts, dis = trav || cheio;
    const marca = on ? 'Escolhida' : (trav ? 'Requer ' + base.nome : (cheio ? 'Sem pontos' : 'Escolher'));
    return `${cab}<button type="button" class="fc-no${on ? ' on' : ''}${base ? ' apr' : ''}" style="--c:var(--${h.caminho})" ${acao} data-v="${h.id}" aria-pressed="${on}" ${dis ? 'disabled' : ''}>
      <span class="fc-no-dot" aria-hidden="true"></span>
      <span class="fc-no-txt"><strong>${esc(nomeHab(h, o.ch))}</strong><span class="suave">${tipoHab(h)}${h.formula ? ', causa dano' : ''}</span>${o.efeito ? `<span class="fc-no-ef">${efeitoTxt(efeitoRodadas(h.efeito))}</span>` : ''}</span>
      <span class="fc-no-m">${marca}</span></button>`;
  }).join('')}</div>`;
}
// E21 (passo 25): grava o nome do jogador (até 40 letras). Vazio ou igual ao canônico = restaura o original.
function salvarNomeHab(id, texto) {
  const h = arvoreClasse().find(x => x.id === id);
  if (!h || !currentChar) return;
  const t = (texto || '').trim().slice(0, 40), m = { ...(currentChar.nomesHab || {}) };
  if (!t || t === h.nome) delete m[id]; else m[id] = t;
  if (Object.keys(m).length) currentChar.nomesHab = m; else delete currentChar.nomesHab;
  fichaUi.renomeando = null;
  salvarPersonagem(); renderFicha();
  showToast(t && t !== h.nome ? 'Nome da habilidade alterado.' : 'Nome original restaurado.');
}
// E21 (passo 24): SVG do caminho, símbolo embutido pelo montar_ficha.py (cam-<id>).
function logoCaminho(id) { return `<svg class="fc-logo" viewBox="0 0 1080 1080" aria-hidden="true"><use href="#cam-${id}"/></svg>`; }

// Escolha de nó (mesma regra na ficha e na criação): tirar base tira os aprimoramentos dela;
// aprimoramento exige a base; não passa dos pontos. Devolve a nova lista.
// D90 (Q1 = A): lib = caminhos liberados; só se compra nó cujo caminho de origem (h.caminho) está liberado.
function alternarNoLista(sel, id, arv, pts, lib) {
  const h = arv.find(x => x.id === id);
  if (!h) return sel;
  if (lib && !sel.includes(id) && !lib.includes(h.caminho)) return sel;
  if (sel.includes(id)) {
    sel = sel.filter(x => x !== id);
    if (h.tipo === 'base') sel = sel.filter(x => { const m = arv.find(k => k.id === x); return !(m && m.tipo !== 'base' && baseDe(m, arv) === h); });
    return sel;
  }
  if (sel.length >= pts) return sel;
  if (h.tipo !== 'base' && !sel.includes((baseDe(h, arv) || {}).id)) return sel;
  return [...sel, id];
}

// ── v4: menu inferior (Combate é um item) ──
function htmlNavFicha(lista, atual, comId) {
  const pulso = emCombateAtivo() ? '<i class="pulso" aria-hidden="true"></i><span class="so-leitor">em andamento</span>' : '';
  return lista.map(([id, nome]) => id === 'combate'
    ? `<button type="button"${comId ? ' id="btn-entrar-combate"' : ''} class="nav-cb" data-f="combate" aria-current="${atual === 'combate' ? 'page' : 'false'}">${IC.combate}<span>${nome}</span>${pulso}</button>`
    : `<button type="button" data-f="aba" data-v="${id}" aria-current="${atual === id ? 'page' : 'false'}">${IC[id] || ''}<span>${nome}</span></button>`).join('');
}
// Da tela de combate para outra aba da ficha, sem encerrar o combate (a sessão fica em turnoState/localStorage).
function irAbaFicha(v) {
  fichaUi.editando = false; fichaUi.mais = false; fichaUi.gav = false;
  fichaAba = v; fichaLadoAba = v === 'ficha' ? fichaLadoAba : v;
  irPara('ficha');
}

// ── v4: roda dos caminhos + gaveta de habilidades ──
const nHabsCam = id => (currentChar.caminhos || []).filter(x => (MAHOU.find(h => h.id === x) || {}).caminho === id).length;
function xyRoda(id) { const a = RODA_ANG[id] * Math.PI / 180; return [150 + 112 * Math.sin(a), 150 - 112 * Math.cos(a)]; }
function linhasRoda() {
  const ids = Object.keys(RODA_ANG), sel = fichaUi.caminho; let s = '';
  ids.forEach((p, i) => ids.slice(i + 1).forEach(q => {
    const [x1, y1] = xyRoda(p), [x2, y2] = xyRoda(q), on = sel !== 'todos' && (p === sel || q === sel);
    s += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"${on ? ' class="on"' : ''}/>`;
  }));
  return s;
}
const centroRoda = () => fichaUi.caminho === 'todos'
  ? '<b>Todos</b><small>toque um caminho</small>'
  : `<b>${CAMINHOS[fichaUi.caminho].nome}</b><small>${CAMINHOS[fichaUi.caminho].verbo}</small>`;
function htmlRoda() {
  const sel = fichaUi.caminho, tem = sel !== 'todos';
  const nos = Object.keys(RODA_ANG).map(id => { const n = nHabsCam(id);
    return `<button type="button" class="fc-cam no" style="--a:${RODA_ANG[id]}deg;--c:var(--${id})" data-f="caminho" data-v="${id}" data-n="${n || ''}" aria-pressed="${sel === id}" title="${esc(nomeCaminho(id))}" aria-label="${CAMINHOS[id].nome}, ${n} escolhidas"><span class="disco"><svg class="fc-cam-i" viewBox="0 0 1080 1080" aria-hidden="true"><use href="#cam-${id}"/></svg></span><span class="no-rot">${CAMINHOS[id].nome}</span></button>`; }).join('');
  return `<div class="roda${tem ? ' sel' : ''}" id="roda" style="--giro:${fichaUi.giro}deg;${tem ? `--c:var(--${sel})` : ''}">
    <svg class="anel" viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="147" fill="none" stroke="currentColor"/><circle cx="150" cy="150" r="139" fill="none" stroke="currentColor" stroke-dasharray="1 6"/><circle cx="150" cy="150" r="58" fill="none" stroke="currentColor" stroke-dasharray="2 4"/></svg>
    <svg class="linhas" id="linhas" viewBox="0 0 300 300" aria-hidden="true">${linhasRoda()}</svg>
    ${nos}
    <button type="button" class="fc-cam fc-todos centro" id="centro" data-f="caminho" data-v="todos" aria-pressed="${!tem}" aria-label="Mostrar todos os caminhos">${centroRoda()}</button></div>`;
}
// Gira a roda até o caminho ficar no topo e atualiza roda, cabeçalho e lista sem refazer a aba (a transição precisa do mesmo elemento).
function selecionarCaminho(id) {
  fichaUi.caminho = id;
  if (id !== 'todos') { const alvo = -RODA_ANG[id]; fichaUi.giro = alvo + 360 * Math.round((fichaUi.giro - alvo) / 360); }
  const r = document.getElementById('roda');
  if (!r) { renderFicha(); return; }
  r.style.setProperty('--giro', fichaUi.giro + 'deg');
  r.classList.toggle('sel', id !== 'todos');
  if (id !== 'todos') r.style.setProperty('--c', `var(--${id})`); else r.style.removeProperty('--c');
  r.querySelectorAll('.no').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === id)));
  document.getElementById('centro').setAttribute('aria-pressed', String(id === 'todos'));
  document.getElementById('linhas').innerHTML = linhasRoda();
  document.getElementById('centro').innerHTML = centroRoda();
  document.getElementById('gavCab').innerHTML = htmlGavCab();
  const gl = document.getElementById('gavLista'); gl.innerHTML = htmlGavLista(); gl.scrollTop = 0;
}
function tipoHabHtml(h) {
  if (!h.transicao) return `<span class="tipo">Base de ${CAMINHOS[h.caminho].nome}</span>`;
  const p = h.transicao.para;
  return `<span class="tipo">${CAMINHOS[h.transicao.de].nome} <span aria-hidden="true">→</span> <span class="tipo-para" style="color:var(--${p})"><svg viewBox="0 0 1080 1080" aria-hidden="true"><use href="#cam-${p}"/></svg>${CAMINHOS[p].nome}</span></span>`;
}
function htmlGavCab() {
  const esc_ = currentChar.caminhos || [], pts = currentChar.pontosCaminho, sel = fichaUi.caminho;
  const travado = emCombateAtivo(), ed = fichaUi.editando && !travado;
  const arv = arvoreClasse(), n = arv.filter(h => esc_.includes(h.id) && (sel === 'todos' || h.caminho === sel)).length;
  const orbes = ed ? `<span class="orbes-pts" aria-hidden="true">${Array.from({ length: pts }, (_, i) => `<span class="orbe${i < esc_.length ? ' on' : ''}"></span>`).join('')}</span>` : '';
  return `<button type="button" class="alca" data-f="gaveta" aria-label="Abrir ou fechar a lista" aria-expanded="${fichaUi.gav}"></button>
    <div class="gav-linha"><h3 style="${sel !== 'todos' ? `--c:var(--${sel})` : ''}">${sel !== 'todos' ? `<svg viewBox="0 0 1080 1080" aria-hidden="true"><use href="#cam-${sel}"/></svg>${CAMINHOS[sel].nome}` : 'Todas'} <small>${n} escolhidas</small></h3>
      <button type="button" class="btn peq${ed ? ' btn-cheio' : ''} fc-editar" data-f="editar" aria-pressed="${ed}" ${travado ? 'disabled' : ''}>${ed ? 'Concluir' : 'Editar'}</button></div>
    <div class="orbes">${orbes}<span class="num fc-pontos">${esc_.length} de ${pts} pontos de caminho</span></div>
    <p class="trava fc-trava">${IC.cadeado}${travado ? 'Em combate: habilidades travadas até sair do combate.' : 'Troca livre fora de combate. Ao entrar em combate, a escolha trava.'}</p>`;
}
function htmlGavLista() {
  const arv = arvoreClasse(), esc_ = currentChar.caminhos || [], pts = currentChar.pontosCaminho, sel = fichaUi.caminho;
  const filtro = h => sel === 'todos' || h.caminho === sel, travado = emCombateAtivo(), todos = sel === 'todos';
  if (fichaUi.editando && !travado) {
    const lib = caminhosLiberados(currentChar), lim = limiteCaminhos(currentChar.nivel);
    const troca = `<div class="fc-niv-l"><strong>Caminhos liberados</strong><span class="suave num">${lib.length} de ${lim}. Toque para trocar; tirar um caminho tira as habilidades dele.</span>
      <div class="fc-duas">${Object.keys(CAMINHOS).map(c => { const on = lib.includes(c), fixo = c === currentChar.camFixo;
        return `<button type="button" class="btn${on ? ' btn-cheio' : ''}${fixo ? ' fc-vinculo' : ''}" data-f="liberar" data-v="${c}" aria-pressed="${on}" ${fixo || (!on && lib.length >= lim) ? 'disabled' : ''}>${esc(nomeCaminho(c))}${fixo ? ' · vínculo' : ''}</button>`; }).join('')}</div>
      ${currentChar.camFixo ? '' : '<button type="button" class="btn peq" data-f="despertar">Escolher caminho de vínculo</button>'}</div>`;
    return troca + htmlListaNos(arv.filter(h => lib.includes(h.caminho) && filtro(h)), arv, esc_, pts, 'data-f="no"', { ch: currentChar });   // D90: só caminhos liberados
  }
  const habs = arv.filter(h => esc_.includes(h.id) && filtro(h));
  const rec = turnoState && turnoState.rec ? turnoState.rec : {};
  const cartao = h => {
    const nome = nomeHab(h, currentChar), ren = fichaUi.renomeando === h.id, custom = !!(currentChar.nomesHab && currentChar.nomesHab[h.id]);
    const pronta = `<span class="fc-pronta${rec[h.id] > 0 ? ' rec' : ''}">${rec[h.id] > 0 ? `Recarga ${rec[h.id]}` : 'Pronta'}</span>`;
    const topo = ren
      ? `<div class="hab-nome"><input class="fc-ren ren" id="hab-nome-${h.id}" type="text" maxlength="40" value="${esc(nome)}" aria-label="Novo nome de ${esc(h.nome)}"></div>
         <div class="fc-ren-acoes"><button type="button" class="btn peq btn-cheio" data-f="salvarNome" data-h="${h.id}">Salvar</button> <button type="button" class="btn peq" data-f="cancelarNome">Cancelar</button></div>`
      : `<div class="hab-nome"><h3>${esc(nome)}</h3><button type="button" class="lapis" data-f="renomear" data-h="${h.id}" aria-label="Renomear ${esc(nome)}">${IC.lapis}</button></div>`;
    return `<article class="card fc-hab hab" style="--c:var(--${h.caminho})">
      <div class="hab-ic">${logoCaminho(h.caminho)}</div>
      <div class="hab-corpo">${topo}${tipoHabHtml(h)}
        <p class="fc-hab-ef">${efeitoTxt(efeitoRodadas(h.efeito))}</p>
        <div class="meta"><span class="num fc-hab-meta">${esc(metaHab(h))}</span>${pronta}</div>
        ${!ren && custom ? `<div class="fc-ren-acoes"><button type="button" class="btn peq" data-f="restaurarNome" data-h="${h.id}">Restaurar nome original</button></div>` : ''}
      </div></article>`;
  };
  return `${habs.length ? '' : '<p class="nota suave">Nenhuma habilidade deste caminho escolhida. Toque em Editar para escolher.</p>'}${habs.map(cartao).join('')}${todos ? htmlRaciais() : ''}`;
}
function htmlAbaHab() {
  if (emCombateAtivo()) fichaUi.editando = false;
  if (!temCaminhos(currentChar)) return `<div class="hv hv-vazio"><h2 class="so-leitor">Caminhos e habilidades</h2>
    <p class="nota suave">Sem caminhos ainda. Quando a história trouxer o contato com a energia, desperte o primeiro caminho.</p>
    ${htmlBtnDespertar()}${htmlRaciais()}</div>`;
  return `<div class="hv"><h2 class="so-leitor">Caminhos e habilidades</h2>
    <div class="hv-roda">${htmlRoda()}</div>
    <section class="gaveta${fichaUi.gav ? ' alta' : ''}" id="gaveta" aria-label="Lista de habilidades">
      <div class="gav-cab" id="gavCab">${htmlGavCab()}</div>
      <div class="gav-lista" id="gavLista">${htmlGavLista()}</div>
    </section></div>`;
}
// Gaveta: arrastar o cabeçalho sobe ou desce a lista; um toque alterna. Só no celular (no computador a lista é fixa).
let gavArr = null;
function gavInicia(e) {
  const cab = e.target.closest('#gavCab'); if (!cab || MQ_LARGA.matches || e.target.closest('button')) return;
  const g = document.getElementById('gaveta'); gavArr = { y: e.clientY, top: g.offsetTop, g, mov: 0 };
  g.style.transition = 'none'; try { cab.setPointerCapture(e.pointerId); } catch (x) {}
}
function gavMove(e) {
  if (!gavArr) return;
  const dy = e.clientY - gavArr.y; gavArr.mov = Math.max(gavArr.mov, Math.abs(dy));
  const baixa = gavArr.g.parentElement.clientHeight >= 700 ? 340 : 300;
  gavArr.g.style.top = Math.max(8, Math.min(baixa, gavArr.top + dy)) + 'px';
}
function gavSolta() {
  if (!gavArr) return;
  const { g, mov } = gavArr, top = g.offsetTop; gavArr = null;
  g.style.transition = ''; g.style.top = '';
  fichaUi.gav = mov < 6 ? !fichaUi.gav : top < 174;
  g.classList.toggle('alta', fichaUi.gav);
  const al = g.querySelector('.alca'); if (al) al.setAttribute('aria-expanded', String(fichaUi.gav));
}

// ── v4: itens (nome do jogador, tipo base, regras de EQUIPAMENTOS, resumo) ──
const ITEM_TIPO = { arma: 'Arma', armadura: 'Armadura', consumivel: 'Consumível' };
const ITEM_IC = { arma: IC.espada, armadura: IC.escudo, consumivel: IC.frasco };
function nomeItem(it) { const eq = EQUIPAMENTOS[it.itemKey]; return (it.nome && it.nome.trim()) || (eq && eq.nome) || ''; }
function salvarNomeItem(i, texto) {
  const it = inventario[i]; if (!it) return;
  const t = (texto || '').trim().slice(0, 40), base = EQUIPAMENTOS[it.itemKey].nome;
  if (!t || t === base) delete it.nome; else it.nome = t;
  fichaUi.itemRen = null; salvarPersonagem(); renderFicha();
  showToast(it.nome ? 'Nome do item alterado.' : 'Nome original restaurado.');
}
function htmlAbaItens() {
  const tot = slotsTotal(), us = slotsUsados(), forv = currentChar.attrs.FOR || 0, vig = currentChar.attrs.VIG || 0;
  const b = calcEquipBonuses(), dano = danoArma();
  const eqs = [dano ? `Dano +${dano}` : '', b.defesa ? `Defesa +${b.defesa}` : '', b.hp ? `Vida +${b.hp}` : '', b.ataque ? `Ataque +${b.ataque}` : ''].filter(Boolean);
  const cards = inventario.map((it, i) => {
    if (!it) return '';
    const eq = EQUIPAMENTOS[it.itemKey]; if (!eq) return '';
    const semFor = eq.reqFOR && forv < eq.reqFOR, nome = nomeItem(it), ren = fichaUi.itemRen === i, custom = nome !== eq.nome;
    const st = [];
    if (eq.dano) st.push(`<span class="stat forte">Dano +${eq.dano}</span>`);
    if (eq.defesa) st.push(`<span class="stat forte">Defesa +${eq.defesa}</span>`);
    if (eq.hp) st.push(`<span class="stat forte">Vida +${eq.hp}</span>`);
    if (eq.ataque) st.push(`<span class="stat forte">Ataque +${eq.ataque}</span>`);
    if (eq.consumivel) st.push(`<span class="stat cura">Cura 1d4 + VIG ${vig}</span>`);
    st.push(`<span class="stat">${eq.slots} ${eq.slots > 1 ? 'slots' : 'slot'}</span>`);
    if (eq.reqFOR) st.push(`<span class="stat${semFor ? ' aviso' : ''}">Requer FOR ${eq.reqFOR}${semFor ? ': sem bônus' : ''}</span>`);
    const topo = ren
      ? `<div class="hab-nome"><input class="fc-ren ren" id="item-nome-${i}" type="text" maxlength="40" value="${esc(nome)}" aria-label="Novo nome para ${esc(eq.nome)}"></div>
         <div class="fc-ren-acoes"><button type="button" class="btn peq btn-cheio" data-f="salvarItem" data-v="${i}">Salvar</button> <button type="button" class="btn peq" data-f="cancelarItem">Cancelar</button>${custom ? ` <button type="button" class="btn peq" data-f="restaurarItem" data-v="${i}">Restaurar nome original</button>` : ''}</div>`
      : `<div class="hab-nome"><strong>${esc(nome)}</strong><button type="button" class="lapis" data-f="renomearItem" data-v="${i}" aria-label="Renomear ${esc(nome)}">${IC.lapis}</button></div>`;
    return `<article class="item${eq.consumivel ? '' : ' eq'}">
      <div class="item-ic">${ITEM_IC[eq.tipo] || IC.itens}</div>
      <div class="item-corpo">${topo}
        <span class="item-tipo">${ITEM_TIPO[eq.tipo] || eq.tipo}${custom ? ' · ' + esc(eq.nome) : ''}</span>
        <div class="stats">${st.join('')}</div>
        <div class="item-acoes"><button type="button" class="btn peq" data-f="item" data-v="${i}">${eq.consumivel ? 'Usar ou remover' : 'Remover'}</button></div>
      </div></article>`;
  }).join('');
  return `<section class="fc-sec"><h2 class="fc-h2 sec-tit"><i></i>Itens</h2>
    <div class="resumo"><span><small>Equipado</small>${eqs.length ? eqs.join(' · ') : 'Nada que dê bônus'}</span><span><small>Slots</small><span class="num">${us} de ${tot}</span></span></div>
    <div class="fc-slots" aria-hidden="true"><div style="width:${tot ? Math.min(100, Math.round(us / tot * 100)) : 0}%"></div></div>
    <span class="num suave fc-p">${us} de ${tot} slots ocupados (FOR × 3)</span>
    <div class="itens">${cards}</div>
    <div class="card fc-itens"><button type="button" class="fc-item" data-f="moedas"><span>Moedas</span><span class="num suave">${moedas}</span></button></div>
    <button type="button" class="fc-add" data-f="addItem">Adicionar item</button></section>`;
}

function htmlRaciais() {
  const rh = currentChar.r && currentChar.r.habRacial;
  if (!rh) return '';
  const a = currentChar.c.atkAttr, b = Math.floor((currentChar.attrs[a] || 0) / 3);
  return `<h3 class="fc-h3">Da raça</h3>` + [rh, rh.ofensiva].filter(x => x && x.nome).map(x => `<article class="card fc-hab">
      <div class="fc-hab-topo"><span class="chip">${esc(currentChar.r.nome)}</span><h3>${esc(x.nome)}</h3></div>
      <p class="fc-hab-ef">${esc(x.efeito)}</p>
      <span class="num suave fc-hab-meta">1d4${b ? ' + ' + b : ''}. Alvo: ${esc(x.alvo)}.</span></article>`).join('');
}

function htmlAbaNotas() {
  const cr = currentChar && currentChar.rId ? crCronicaDe(currentChar) : [];   // E7: recalculada das escolhas salvas
  return (cr.length ? `<section class="fc-sec fc-cronica"><h2 class="fc-h2">Crônica</h2>
    ${cr.map(t => `<p class="narrativa">${esc(t)}</p>`).join('')}</section>` : '') +
    `<section class="fc-sec"><label for="fc-notas" class="fc-h2">Notas da sessão</label>
    <textarea id="fc-notas" class="fc-notas" rows="10" placeholder="O que aconteceu, quem vocês conheceram, o que ficou pendente"></textarea>
    <span class="suave fc-p">Salvo sozinho neste aparelho.</span></section>`;
}

function renderRolagemFicha() {
  const el = document.getElementById('ficha-rolagem'), r = fichaUi.roll;
  document.getElementById('tela-ficha').classList.toggle('com-rolagem', !!r);   // abre espaço no fim da rolagem
  if (!r) { el.innerHTML = ''; el.classList.add('oculto'); return; }
  el.classList.remove('oculto');
  el.innerHTML = `<div class="fc-roll-n"><span>Número</span><strong class="num">${esc(r.total)}</strong></div>
    <div class="fc-roll-t"><span>Resultado da rolagem</span><span class="num">${esc(r.txt)}</span></div>
    <div class="fc-roll-b">${r.repetir ? '<button type="button" class="fc-denovo" data-f="denovo">Rolar de novo</button>' : ''}
      <button type="button" class="fc-roll-x" data-f="fecharRoll" aria-label="Fechar resultado">${X_SVG}</button></div>`;
}

function renderFolhaFicha() {
  if (!fichaVisivel()) return;
  const f = document.getElementById('folhas'), fu = fichaUi;
  if (!fu.folha) { if (f.dataset.dono === 'ficha') { f.innerHTML = ''; f.onclick = null; } return; }
  const topo = t => `<div class="fc-linha"><h2 class="fc-h2">${t}</h2><button type="button" class="btn btn-texto" data-f="fechar">Fechar</button></div>`;
  let h = '';
  if (fu.folha === 'vida' || fu.folha === 'moedas') {
    const vida = fu.folha === 'vida';
    const teclas = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Limpar', '0', 'Apagar']
      .map(k => `<button type="button" class="fc-tecla" data-f="tecla" data-v="${k}">${k}</button>`).join('');
    const acoes = vida
      ? '<button type="button" class="fc-ap dano" data-f="aplicar" data-v="dano">Receber dano</button><button type="button" class="fc-ap cura" data-f="aplicar" data-v="cura">Curar</button>'
      : '<button type="button" class="fc-ap dano" data-f="aplicar" data-v="gastar">Gastar</button><button type="button" class="fc-ap cura" data-f="aplicar" data-v="ganhar">Ganhar</button>';
    h = `${topo(vida ? `Vida ${currentHp}/${hpMaxFicha()}` : `Moedas ${moedas}`)}
      <span class="num fc-entrada" id="fc-entrada">${fu.entrada || '0'}</span>
      <div class="fc-teclado">${teclas}</div><div class="fc-duas">${acoes}</div>
      ${vida ? '<p class="suave fc-p">Redução de Dano e Absorção Total ativas são descontadas sozinhas.</p>' : ''}`;
  } else if (fu.folha === 'item') {
    const it = inventario[fu.item], eq = it && EQUIPAMENTOS[it.itemKey];
    if (!eq) { fu.folha = null; f.innerHTML = ''; return; }
    h = `${topo(esc(nomeItem(it)))}<span class="num">${esc(bonusItem(eq)) || 'Sem bônus'}. Ocupa ${eq.slots} ${eq.slots > 1 ? 'slots' : 'slot'}.</span>
      ${eq.reqFOR ? `<span class="suave">Requer FOR ${eq.reqFOR}; abaixo disso não dá bônus.</span>` : ''}
      <div class="fc-duas">${eq.consumivel ? '<button type="button" class="fc-ap cura" data-f="usar">Usar</button>' : ''}
        <button type="button" class="fc-ap fantasma" data-f="remover">Remover</button></div>`;
  } else if (fu.folha === 'nivel') {
    if (!podeSubir()) { fu.folha = null; f.innerHTML = ''; return; }
    h = `${topo('Subir de nível')}${htmlFolhaNivel()}`;
  } else if (fu.folha === 'despertar') {
    if (!fu.desp || emCombateOuTela()) { fu.folha = null; f.innerHTML = ''; return; }
    h = `${topo('Despertar caminho')}${htmlFolhaDespertar()}`;
  } else if (fu.folha === 'add') {
    const livre = slotsTotal() - slotsUsados(), forv = currentChar.attrs.FOR || 0;
    h = `${topo('Adicionar item')}<span class="suave num">${livre} ${livre === 1 ? 'slot livre' : 'slots livres'}.</span>
      <div class="fc-itens-add">${Object.entries(EQUIPAMENTOS).map(([k, eq]) => {
        const falta = eq.slots > livre, semFor = eq.reqFOR && forv < eq.reqFOR;
        const nota = falta ? 'Sem espaço' : (semFor ? `Requer FOR ${eq.reqFOR}` : `${eq.slots} ${eq.slots > 1 ? 'slots' : 'slot'}`);
        return `<button type="button" class="fc-item" data-f="add" data-v="${k}" ${falta ? 'disabled' : ''}>
          <span class="fc-no-txt"><strong>${esc(eq.nome)}</strong><span class="suave">${esc(bonusItem(eq))}</span></span>
          <span class="num fc-no-m">${nota}</span></button>`;
      }).join('')}</div>`;
  }
  f.dataset.dono = 'ficha';
  f.innerHTML = `<div class="folha-fundo"><div class="folha" role="dialog" aria-label="${fu.folha === 'vida' ? 'Alterar vida' : fu.folha === 'moedas' ? 'Moedas' : fu.folha === 'nivel' ? 'Subir de nível' : fu.folha === 'despertar' ? 'Despertar caminho' : 'Itens'}">${h}</div></div>`;
  f.onclick = cliqueFolhaFicha;
  f.oninput = e => { if (e.target.id !== 'desp-traco' || !fichaUi.desp) return;   // D92: traço livre sem redesenhar a folha
    fichaUi.desp.traco = e.target.value; const ok = document.getElementById('desp-ok'); if (ok) ok.disabled = !despOk(); };
}

// ── D92: despertar dos caminhos (1º = vínculo, permanente, com traço físico lúdico) ──
function htmlBtnDespertar() {
  const ch = currentChar; if (temCaminhos(ch) && ch.camFixo) return '';
  const legado = temCaminhos(ch), comb = emCombateOuTela();
  return `<button type="button" class="fc-despertar" id="btn-despertar" data-f="despertar" ${comb ? 'disabled' : ''}>${IC.brilho}
    <span><strong>${legado ? 'Escolher caminho de vínculo' : 'Despertar caminho'}</strong><small>${comb ? 'Depois do combate' : legado ? 'Um dos seus caminhos fica para sempre' : 'Primeiro contato com a energia'}</small></span></button>`;
}
function abrirDespertar() {
  if (emCombateOuTela() || (temCaminhos(currentChar) && currentChar.camFixo)) return;
  fichaUi.desp = { fixo: null, outros: [], traco: '' };
  fichaUi.folha = 'despertar'; fichaUi.mais = false; renderFolhaFicha();
}
function despOk() {
  const d = fichaUi.desp, legado = temCaminhos(currentChar);
  return !!(d && d.fixo && d.traco.trim() && (legado || d.outros.length === limiteCaminhos(currentChar.nivel) - 1));
}
function htmlFolhaDespertar() {
  const ch = currentChar, d = fichaUi.desp, legado = temCaminhos(ch), lim = limiteCaminhos(ch.nivel);
  const opcoes = legado ? caminhosLiberados(ch) : Object.keys(CAMINHOS);
  const bt = (c, on, acao, off) => `<button type="button" class="btn${on ? ' btn-cheio' : ''}" data-f="${acao}" data-v="${c}" aria-pressed="${on}" title="${esc(nomeCaminho(c))}" ${off ? 'disabled' : ''}>${esc(CAMINHOS[c].nome)}</button>`;
  let h = `<p class="suave fc-p">O caminho de vínculo é para sempre e muda uma característica do corpo (só narrativa). Os outros trocam a qualquer momento, fora de combate.</p>
    <div class="fc-niv"><div class="fc-niv-l"><strong>Caminho de vínculo</strong>
      <div class="fc-duas">${opcoes.map(c => bt(c, d.fixo === c, 'despFixo')).join('')}</div></div>`;
  if (d.fixo) {
    h += `<div class="fc-niv-l"><strong>Marca no corpo</strong><span class="suave">Escolha uma ou escreva a sua.</span>
      <div class="fc-marcas">${(TRACOS_CAM[d.fixo] || []).map((m, i) => `<button type="button" class="btn peq${d.traco === m ? ' btn-cheio' : ''}" data-f="despMarca" data-v="${i}">${esc(m)}</button>`).join('')}</div>
      <input class="fc-ren" id="desp-traco" type="text" maxlength="80" value="${esc(d.traco)}" aria-label="Marca no corpo"></div>`;
    if (!legado && lim > 1) h += `<div class="fc-niv-l"><strong>Outros caminhos</strong><span class="suave num">${d.outros.length} de ${lim - 1}. Trocam fora de combate.</span>
      <div class="fc-duas">${Object.keys(CAMINHOS).filter(c => c !== d.fixo).map(c => { const on = d.outros.includes(c); return bt(c, on, 'despOutro', !on && d.outros.length >= lim - 1); }).join('')}</div></div>`;
  }
  return h + `</div><button type="button" class="fc-ap cura" data-f="despConfirmar" id="desp-ok" ${despOk() ? '' : 'disabled'}>Despertar</button>`;
}
function confirmarDespertar() {
  const ch = currentChar, d = fichaUi.desp;
  if (!despOk() || emCombateOuTela()) return;
  const legado = temCaminhos(ch);
  ch.camFixo = d.fixo; ch.traco = d.traco.trim();
  if (!legado) { ch.caminhosLib = [d.fixo, ...d.outros]; ch.caminhos = []; }
  fichaUi.desp = null; fichaUi.folha = null;
  salvarPersonagem();
  if (!legado) {
    fichaUi.editando = true; fichaUi.gav = true; fichaUi.caminho = 'todos';
    if (layoutAtual() === 'ficha2') fichaLadoAba = 'hab'; else fichaAba = 'hab';
  }
  renderFicha(); window.scrollTo(0, 0);
  showToast(legado ? `Vínculo: ${nomeCaminho(d.fixo)}.` : `${nomeCaminho(d.fixo)} despertou. Escolha ${ch.pontosCaminho} pontos de habilidade.`);
}

function abrirPersonagens() {
  fichaUi.folha = null;
  const saves = lerSaves();
  const itens = Object.keys(saves).map(n => {
    const s = saves[n], ch = s.char, emUso = currentChar && n === currentChar.nome, enc = encodeURIComponent(n);
    if (persConfirma === n) return `<div class="card fc-perso fc-perso-conf" role="group" aria-label="Excluir ${esc(n)}">
      <p class="fc-perso-pergunta"><strong>Excluir ${esc(n)}?</strong> <span class="suave">Não dá para desfazer.</span></p>
      <div class="fc-perso-acoes"><button type="button" class="btn btn-cheio" data-confirmar="${enc}">Confirmar</button>
      <button type="button" class="btn" data-cancelar-excluir>Cancelar</button></div></div>`;
    const av = s.photo ? `<img src="${s.photo}" alt="">` : esc(n[0] || '?');
    return `<div class="card fc-perso${emUso ? ' uso' : ''}">
      <button type="button" class="fc-perso-abrir" data-abrir="${enc}">
      <span class="avatar" aria-hidden="true">${av}</span>
      <span class="fc-no-txt"><strong>${esc(n)}</strong><span class="suave">${esc(linhaPersonagem(ch))}</span></span>
      <span class="fc-no-m">${emUso ? 'Em uso' : 'Abrir'}</span></button>
      <button type="button" class="fc-perso-excluir" data-excluir="${enc}" aria-label="Excluir ${esc(n)}">Excluir</button></div>`;
  }).join('');
  const f = document.getElementById('folhas');
  f.dataset.dono = 'pers';
  f.innerHTML = `<div class="folha-fundo" data-fechar><div class="folha" role="dialog" aria-label="Personagens">
    <div class="fc-linha"><h2 class="fc-h2">Personagens</h2>
      <button type="button" class="btn btn-texto" data-fechar>Fechar</button></div>
    ${itens}
    <button type="button" class="btn btn-cheio" data-novo style="border-radius:14px;min-height:52px">Criar novo personagem</button>
    <button type="button" class="btn" data-acao="tema" data-tema-rotulo style="border-radius:14px"></button>
    <p class="suave fc-p">Raça, origem, personalidade e ofício não mudam depois de criados. Na ficha você troca habilidades (fora de combate), itens e notas.</p>
  </div></div>`;
  aplicarTema(document.documentElement.dataset.tema);
  f.onclick = e => {
    const abrir = e.target.closest('[data-abrir]');
    if (abrir) {
      f.innerHTML = ''; persConfirma = null; fichaUi = { ...fichaUi, roll: null, editando: false, folha: null };
      carregarPersonagem(decodeURIComponent(abrir.dataset.abrir)); irPara('ficha'); return;
    }
    const ex = e.target.closest('[data-excluir]');
    if (ex) { persConfirma = decodeURIComponent(ex.dataset.excluir); abrirPersonagens(); f.querySelector('[data-confirmar]')?.focus(); return; }
    const cf = e.target.closest('[data-confirmar]');
    if (cf) { confirmarExclusaoPersonagem(decodeURIComponent(cf.dataset.confirmar)); return; }
    if (e.target.closest('[data-cancelar-excluir]')) { persConfirma = null; abrirPersonagens(); f.querySelector('[data-excluir]')?.focus(); return; }
    if (e.target.closest('[data-novo]')) { f.innerHTML = ''; persConfirma = null; irPara('criacao'); return; }
    if (e.target.matches('[data-fechar]') || e.target.closest('button[data-fechar]')) { f.innerHTML = ''; persConfirma = null; }
  };
}

// E20: depois do "Confirmar". Em uso: abre o restante (ou a criação, se não sobrou nenhum) e fecha a folha.
// Fora de uso: só atualiza a lista; a ficha aberta segue igual. Toast com atraso: a folha aberta esconde o toast (E8).
function confirmarExclusaoPersonagem(nome) {
  const f = document.getElementById('folhas');
  persConfirma = null;
  const r = excluirPersonagem(nome);
  if (!r) { abrirPersonagens(); return; }
  if (r.eraUso) {
    f.innerHTML = '';
    fichaUi = { ...fichaUi, roll: null, editando: false, folha: null };
    irPara(r.abrir ? 'ficha' : 'criacao');
  } else abrirPersonagens();
  setTimeout(() => showToast('Personagem excluído.'), 0);
}
