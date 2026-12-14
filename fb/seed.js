// Dados inventados da demonstração, montados em volta do dia de hoje (nenhum dado real)
const P = [
    ['u_ger', 'Gestor Teste', 'gerente', '', 'gerente@demo.com'],
    ['u_coo', 'Coordenador Teste', 'coordenador', 'eq2', 'coordenador@demo.com'],
    ['u_anj1', 'Anjo Teste', 'anjo', 'eq1', 'anjo@demo.com'],
    ['u_anj2', 'Anjo Teste 2', 'anjo', 'eq2', 'anjo2@demo.com'],
    ['u_c1', 'Corretor Teste', 'corretor', 'eq1', 'corretor@demo.com'],
    ['u_c2', 'Corretor Teste 2', 'corretor', 'eq1', 'larissa@demo.com'],
    ['u_c3', 'Corretor Teste 3', 'corretor', 'eq1', 'diego@demo.com'],
    ['u_c4', 'Corretor Teste 4', 'corretor', 'eq1', 'fernanda@demo.com'],
    ['u_c5', 'Corretor Teste 5', 'corretor', 'eq2', 'thiago@demo.com'],
    ['u_c6', 'Corretor Teste 6', 'corretor', 'eq2', 'mariana@demo.com'],
    ['u_c7', 'Corretor Teste 7', 'corretor', 'eq2', 'gabriel@demo.com'],
    ['u_c8', 'Corretor Teste 8', 'corretor', 'eq2', 'aline@demo.com'],
    ['u_sdr1', 'SDR Teste', 'sdr', 'eq1', 'sdr@demo.com'],
    ['u_sdr2', 'SDR Teste 2', 'sdr', 'eq2', 'sdr2@demo.com']
  ];
export const CONTAS = Object.fromEntries([...P.filter(p => p[2] !== 'gerente').map(p => [p[4], p[0]]), ['novo@demo.com', 'u_novo']]);
export function gerarSeed() {
  let semente = 20261214;
  const rnd = () => { semente = (semente * 1103515245 + 12345) % 2147483648; return semente / 2147483648; };
  const pick = a => a[Math.floor(rnd() * a.length)];
  const entre = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const hoje = new Date(); hoje.setHours(12, 0, 0, 0);
  const dia = n => { const d = new Date(hoje); d.setDate(d.getDate() + n); return d; };
  const ts = (d, h = 10, m = 0) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x.getTime(); };
  const util = d => d.getDay() !== 0;
  const DB = {};
  const put = (p, o) => { DB[p] = o; };

  // ---------- equipes e pessoas ----------
  put('equipes/eq1', { nome: 'Equipe Teste 1', icone: '🦅', ordem: 1 });
  put('equipes/eq2', { nome: 'Equipe Teste 2', icone: '🦁', ordem: 2 });
  const membros = { u_anj1: ['u_c1', 'u_c2'], u_anj2: ['u_c5', 'u_c6'] };
  const contas = {};
  const inicio = ts(dia(-120));
  P.forEach(([uid, nome, papel, equipe, email], i) => {
    contas[email] = uid;
    const perfil = { nome, email, telefone: '(00) 9' + entre(1000, 9999) + '-' + entre(1000, 9999), papel, equipe, status: 'ativo', criadoEm: inicio + i * 3600e3, aprovadoEm: inicio + i * 3600e3, aprovadoPor: 'u_ger', foto: '' };
    if (membros[uid]) { perfil.membros = membros[uid]; perfil.membrosNomes = membros[uid].map(u => (P.find(x => x[0] === u) || [])[1] || ''); }
    put('perfis/' + uid, perfil);
    put('ranking_pessoas/' + uid, { nome, equipe, papel, status: 'ativo', criadoEm: perfil.criadoEm, bloqueadoEm: 0, membros: membros[uid] || [], foto: '', liberadoEm: 0, trocasEquipe: [] });
    put('usuarios/' + uid, { profile: { name: nome, nameSet: true, color: '#E65100', theme: 'auto', notif: false, notifMin: 15 }, tasks: [] });
  });
  contas['novo@demo.com'] = 'u_novo';
  put('perfis/u_novo', { nome: 'Novo Teste', email: 'novo@demo.com', telefone: '(00) 98888-7777', papel: 'corretor', status: 'pendente', equipe: '', criadoEm: ts(dia(-1), 16) });
  put('usuarios/u_novo', { profile: { name: 'Novo Teste', nameSet: true, color: '#E65100', theme: 'auto', notif: false, notifMin: 15 }, tasks: [] });
  put('config/instalacao', { gerenteUid: 'u_ger', em: inicio });
  const pessoa = uid => { const p = P.find(x => x[0] === uid); return { uid, nome: p[1], papel: p[2], equipe: p[3] }; };
  const corretores = P.filter(p => p[2] === 'corretor').map(p => pessoa(p[0]));
  const sdrs = P.filter(p => p[2] === 'sdr').map(p => pessoa(p[0]));
  const quemPontua = P.filter(p => ['corretor', 'sdr', 'anjo', 'coordenador'].includes(p[2])).map(p => pessoa(p[0]));

  // ---------- tarefas de exemplo na agenda ----------
  const tarefas = (uid) => [
    { id: 1, title: 'Ligar para os clientes com carta aprovada', date: iso(hoje), time: '09:30', done: false, priority: 'alta', cat: 'trabalho', repeat: '', notes: '', phone: '', subtasks: [] },
    { id: 2, title: 'Confirmar as visitas de amanhã', date: iso(hoje), time: '16:00', done: false, priority: '', cat: 'trabalho', repeat: '', notes: '', phone: '', subtasks: [] },
    { id: 3, title: 'Separar a documentação da reserva', date: iso(dia(1)), time: '10:00', done: false, priority: '', cat: 'trabalho', repeat: '', notes: '', phone: '', subtasks: [] }
  ];
  ['u_c1', 'u_ger', 'u_sdr1', 'u_anj1'].forEach(u => { DB['usuarios/' + u].tasks = tarefas(u); });

  // ---------- imóveis ----------
  const EMPS = [
    ['Residencial Jardim Aurora', 'Construtora Alfa', 'Bairro Novo', 189900, '2 quartos', '42 m²', 'Pronto para morar'],
    ['Condomínio Vila Serena', 'Construtora Beta', 'Alto Branco', 199900, '2 quartos com varanda', '45 m²', 'Entrega em 8 meses'],
    ['Residencial Parque das Palmeiras', 'Construtora Alfa', 'Jardim Cidade', 174900, '2 quartos', '40 m²', 'Pronto para morar'],
    ['Residencial Bosque Azul', 'Construtora Gama', 'Vale Verde', 209900, '2 quartos com suíte', '48 m²', 'Entrega em 14 meses'],
    ['Condomínio Mirante do Sol', 'Construtora Beta', 'Centro Norte', 219900, '3 quartos', '55 m²', 'Entrega em 18 meses'],
    ['Residencial Recanto Verde', 'Construtora Gama', 'Parque Sul', 169900, '2 quartos', '39 m²', 'Pronto para morar']
  ];
  const brl = n => 'R$ ' + n.toLocaleString('pt-BR');
  EMPS.forEach((e, i) => put('empreendimentos/emp' + (i + 1), {
    nome: e[0], construtora: e[1], local: e[2], endereco: 'Rua Exemplo, ' + (100 + i * 20) + ' · ' + e[2], preco: 'A partir de ' + brl(e[3]), avaliacao: brl(e[3] + 8000),
    quartos: e[4], area: e[5], entrega: e[6], unidades: entre(4, 30) + ' unidades disponíveis', desc: 'Condomínio fechado com área de lazer, portaria e vaga de garagem. Aceita Minha Casa Minha Vida com subsídio.',
    contato: '', mapa: '', materiais: [], capa: '', nFotos: 0, views: entre(5, 60), criadoPor: 'u_ger', criadoEm: inicio, atualizadoEm: ts(dia(-entre(1, 20))), fonte: 'manual'
  }));
  const empNome = () => pick(EMPS)[0];

  // ---------- clientes inventados ----------
  const NOMES = ['Ana', 'João', 'Maria', 'José', 'Paula', 'Pedro', 'Sônia', 'Marcelo', 'Cláudia', 'Rogério', 'Tatiane', 'Eduardo', 'Vanessa', 'Ricardo', 'Simone', 'Fábio', 'Daniela', 'Leandro', 'Kátia', 'Wellington', 'Jéssica', 'Sérgio', 'Elaine', 'Márcio', 'Adriana', 'Rafaela', 'Otávio', 'Cristina', 'Hugo', 'Débora', 'Wagner', 'Michele', 'Felipe', 'Rosana', 'Igor', 'Luana', 'Nelson', 'Viviane', 'César', 'Bianca'];
  const SOBR = ['Silva', 'Santos', 'Oliveira', 'Pereira', 'Costa', 'Ribeiro', 'Carvalho', 'Gomes', 'Araújo', 'Mendes', 'Cavalcanti', 'Moura', 'Batista', 'Teixeira', 'Correia', 'Dias', 'Pinto', 'Xavier', 'Castro', 'Vasconcelos'];
  const fone = () => { const n = entre(10000000, 99999999); return { tel: '(00) 9' + String(n).slice(0, 4) + '-' + String(n).slice(4), norm: '00' + String(n) }; };
  const cliente = () => pick(NOMES) + ' ' + pick(SOBR);
  const ORIG = ['CRM', 'CRM', 'CRM', 'Instagram', 'Facebook', 'Indicação', 'WhatsApp', 'Plantão'];
  const HORAS = ['09:00', '09:30', '10:00', '10:30', '11:00', '14:00', '14:30', '15:00', '15:30', '16:00', '17:00'];

  // ---------- visitas (últimos 75 dias e próximos 6) ----------
  let nv = 0; const realizadasPorCli = [];
  for (let k = -75; k <= 6; k++) {
    const d = dia(k); if (!util(d)) continue;
    corretores.forEach(c => {
      const q = rnd() < 0.55 ? (rnd() < 0.35 ? 2 : 1) : 0;
      for (let j = 0; j < q; j++) {
        const f = fone(), nome = cliente(), passado = k < 0 || (k === 0 && rnd() < 0.5);
        let status;
        if (passado) { const r = rnd(); status = r < 0.58 ? 'Realizada' : r < 0.74 ? 'Não compareceu' : r < 0.84 ? 'Cancelada' : r < 0.92 ? 'Reagendada' : 'Confirmada'; }
        else status = rnd() < 0.5 ? 'Confirmada' : 'Pendente';
        const sdr = rnd() < 0.3 ? sdrs.find(s => s.equipe === c.equipe) : null;
        const id = 'v' + (++nv);
        const v = {
          date: iso(d), time: pick(HORAS), cliente: nome, telefone: f.tel, telNorm: f.norm, empreendimento: empNome(), status, obs: '',
          origem: sdr ? 'CRM' : pick(ORIG), indicadoPor: '', origemDetalhe: '', motivoPerda: status === 'Cancelada' ? pick(['Parou de responder', 'Adiou a compra', 'Renda insuficiente']) : '',
          avaliacao: rnd() < 0.6 ? 'Aprovado' : 'Em análise', corretorUid: c.uid, corretorNome: c.nome, equipe: c.equipe,
          criadoPor: sdr ? sdr.uid : c.uid, criadoEm: ts(dia(k - entre(1, 5)), entre(9, 18)), atualizadoEm: ts(d, 18), semPontos: false,
          sdrUid: sdr ? sdr.uid : '', sdrNome: sdr ? sdr.nome : '', feirao: false
        };
        if (status === 'Realizada') {
          v.realizadaEm = ts(d, 12);
          const r = rnd(); if (r < 0.12) { v.resultado = 'fechou'; } else if (r < 0.6) { v.resultado = 'nao_fechou'; v.resultadoMotivo = pick(['Vai pensar', 'Não gostou do imóvel', 'Sem valor para a entrada']); }
          if (v.resultado) { v.resultadoEm = ts(d, 13); v.resultadoPor = c.uid; }
          realizadasPorCli.push({ v, id });
        }
        put('visitas/' + id, v);
        put('ranking/' + id, { equipe: v.equipe, corretorUid: v.corretorUid, corretorNome: v.corretorNome, date: v.date, status: v.status, semPontos: false, criadoEm: v.criadoEm, criadoPor: v.criadoPor, sdrUid: v.sdrUid, sdrNome: v.sdrNome, empreendimento: v.empreendimento, feirao: false, bfq: false });
      }
    });
  }

  // ---------- cartas aprovadas ----------
  const docsCarta = () => ({ rg: true, renda: rnd() < 0.8, fgts: rnd() < 0.6, civil: rnd() < 0.7, residencia: rnd() < 0.8, ctps: rnd() < 0.5 });
  for (let i = 1; i <= 46; i++) {
    const c = pick(corretores), d = dia(-entre(0, 70)), f = fone(), valor = pick([174900, 189900, 199900, 209900]);
    const r = rnd(), status = r < 0.45 ? 'Aprovada' : r < 0.7 ? 'Em negociação' : r < 0.85 ? 'Venda fechada' : 'Desistiu';
    const v = new Date(d); v.setMonth(v.getMonth() + 6);
    const carta = { cliente: cliente(), telefone: f.tel, telNorm: f.norm, cpf: '', cpfNorm: '', data: iso(d), validade: iso(v), valor, subsidio: pick([0, 12000, 25000, 38000, 55000]), renda: pick([1800, 2200, 2600, 3100, 3800, 4500]),
      banco: 'Caixa', empreendimento: empNome(), status, obs: '', indicacao: rnd() < 0.15, motivoPerda: status === 'Desistiu' ? 'Adiou a compra' : '', corretorUid: c.uid, corretorNome: c.nome, equipe: c.equipe,
      docs: docsCarta(), criadoPor: c.uid, criadoEm: ts(d, 11), atualizadoEm: ts(d, 15), semPontos: false };
    if (status === 'Venda fechada') carta.vendaEm = iso(dia(-entre(0, 20)));
    put('cartas/ct' + i, carta);
    put('ranking_cartas/ct' + i, { equipe: c.equipe, corretorUid: c.uid, corretorNome: c.nome, data: carta.data, status, valor, vendaEm: carta.vendaEm || '', docsCompletos: Object.values(carta.docs).every(Boolean), semPontos: false, indicacao: carta.indicacao });
  }

  // ---------- avaliações de crédito (documentações) ----------
  const ST_AV = ['AVALIAÇÃO', 'AVALIAÇÃO', 'DOC PENDENTE', 'APROVADO', 'APROVADO', 'APROVADO', 'CONDICIONADO', 'REPROVADO', 'RESTRIÇÕES', 'SEM ENTRADA'];
  for (let i = 1; i <= 170; i++) {
    const c = rnd() < 0.85 ? pick(corretores) : pick(sdrs), d = dia(-entre(0, 70)); if (!util(d)) continue;
    const f = fone(), st = pick(ST_AV), quando = ts(d, entre(9, 17));
    put('avaliacoes/av' + i, { aba: c.nome.split(' ')[0].toUpperCase(), nome: cliente(), telefone: f.tel, telNorm: f.norm, cpf: '', cpfNorm: '', data: iso(d), origem: 'app', grupo: '', linha: i,
      parcela: '', renda: String(pick([1800, 2200, 2600, 3100, 3800])), dataEstimada: false, corretorUid: c.uid, corretorNome: c.nome, equipe: c.equipe, aprovacao: st.startsWith('APROVADO') ? st : '', status: st,
      statusEm: quando + 86400e3, naPlanilha: false, criadoEm: quando, atualizadoEm: quando + 86400e3, historico: [{ status: 'AVALIAÇÃO', em: quando }, ...(st !== 'AVALIAÇÃO' ? [{ status: st, em: quando + 86400e3 }] : [])], envios: [] });
  }

  // ---------- reservas ----------
  const ETAPAS = ['AVALIAÇÃO DO IMOVEL', 'ENTREVISTA', 'FORMULÁRIO', 'CONFORMIDADE', 'ASSINATURA AGENDADA', 'ASSINOU', 'ASSINOU', 'AGUARDANDO UND', 'CAIU RESERVA'];
  const fechou = realizadasPorCli.filter(x => x.v.resultado === 'fechou');
  for (let i = 1; i <= 16; i++) {
    const base = fechou[i - 1], c = base ? corretores.find(x => x.uid === base.v.corretorUid) : pick(corretores);
    const d = base ? new Date(base.v.date + 'T12:00:00') : dia(-entre(0, 60)), e = pick(EMPS), et = pick(ETAPAS);
    const r = { cliente: base ? base.v.cliente : cliente(), telefone: base ? base.v.telefone : fone().tel, telNorm: base ? base.v.telNorm : '', cpf: '', cpfNorm: '', corretorTexto: c.nome, corretorUids: [c.uid],
      empreendimento: e[0], construtora: e[1], valor: e[3], entrada: pick([0, 2000, 5000]), dia: iso(d), comissao: '', percentual: '5', origem: base && base.v.sdrUid ? 'SDR' : pick(['CRM', 'Indicação', 'Instagram']),
      etapa: et, etapaEm: ts(d, 16), etapaPor: 'u_ger', etapaHist: [{ etapa: et, em: ts(d, 16), por: 'u_ger' }], tipoVenda: 'lead', criadoPor: c.uid, criadoEm: ts(d, 15), atualizadoEm: ts(d, 16), fonte: 'app' };
    if (et === 'CAIU RESERVA') { r.caiu = true; r.caiuEm = ts(d, 17); r.motivoCaiu = 'Cliente desistiu'; }
    if (base && base.v.sdrUid) { r.sdrUid = base.v.sdrUid; r.sdrNome = base.v.sdrNome; r.sdrManual = false; }
    put('reservas/rs' + i, r);
    if (base) DB['visitas/' + base.id].reservaId = 'rs' + i;
  }

  // ---------- presença, ligações, leads e resumos das SDRs ----------
  const ativ = {};
  const ra = (uid, d) => { const p = pessoa(uid), m = iso(d).slice(0, 7), k = m + '_' + uid; return ativ[k] || (ativ[k] = { uid, mes: m, nome: p.nome, equipe: p.equipe, lig: {}, ligu: {}, pres: {}, atualizadoEm: Date.now() }); };
  for (let k = -45; k <= 0; k++) {
    const d = dia(k); if (!util(d)) continue; const di = iso(d), linhas = [];
    quemPontua.forEach(p => {
      if (k === 0 && rnd() < 0.3) return;
      if (rnd() < 0.9) { const h = 8, m = entre(40, 59) + (rnd() < 0.2 ? 30 : 0); const ent = ts(d, h + Math.floor(m / 60), m % 60);
        put('checkins/' + di + '_' + p.uid, { dia: di, mes: di.slice(0, 7), uid: p.uid, nome: p.nome, equipe: p.equipe, papel: p.papel, entrada: ent, via: 'gps', local: { lat: -7.12, lng: -34.86, prec: 20 }, dist: entre(5, 60), registrado: ent, ...(k < 0 ? { saida: ts(d, 18, entre(0, 30)) } : {}) });
        ra(p.uid, d).pres[di] = true; }
      const lig = p.papel === 'sdr' ? entre(30, 70) : entre(5, 40); ra(p.uid, d).lig[di] = lig; ra(p.uid, d).ligu[di] = Math.round(lig * 0.8);
      if (p.papel === 'corretor') linhas.push({ uid: p.uid, nome: p.nome, equipe: p.equipe, leads: entre(2, 9) });
    });
    if (k < 0) put('leads_dia/' + di, { dia: di, total: linhas.reduce((a, x) => a + x.leads, 0), importado: false, fechadoEm: ts(d, 19), linhas });
    sdrs.forEach(s => {
      if (k === 0) return;
      const leads = entre(7, 18), docs = entre(2, 7), cpf = entre(1, 4);
      put('sdr_resumos/' + di + '_' + s.uid, { dia: di, novos: { crm: { lead: leads, doc: docs, cpf }, insta: { lead: entre(0, 3), doc: 0, cpf: 0 } }, recuperados: { crm: { lead: entre(5, 15), doc: entre(0, 3), cpf: entre(0, 2) }, insta: { lead: 0, doc: 0, cpf: 0 } },
        aprovDia: entre(0, 2), aprovOutroCca: rnd() < 0.2 ? 1 : 0, autor: s.nome, sdrUid: s.uid, sdrNome: s.nome, equipe: s.equipe, texto: '', por: s.uid, em: ts(d, 18) });
    });
  }
  Object.entries(ativ).forEach(([k, v]) => put('ranking_ativ/' + k, v));

  // ---------- bolsão de leads ----------
  for (let i = 1; i <= 14; i++) {
    const f = fone(), em = Date.now() - entre(1, 48) * 3600e3;
    put('bolsao/bz' + i, { criativo: pick(['Anúncio casa pronta', 'Anúncio subsídio', 'Anúncio sem entrada']), nome: cliente(), telefone: f.tel, telNorm: f.norm, origem: 'CRM', motivo: '', empreendimento: empNome(), obs: '', ref: '',
      pegoPor: '', criadoEm: em, criadoPor: 'u_ger', criadoNome: 'Gestor Teste', tentativas: 0, ordem: em, historico: [], status: 'livre' });
  }

  // ---------- pastas para o correspondente ----------
  const AN = ['enviada', 'em_analise', 'pendencia', 'aprovada', 'aprovada', 'reprovada'];
  AN.forEach((st, i) => {
    const c = corretores[i], d = dia(-entre(1, 15)), f = fone();
    const a = { tipo: 'analise', cliente: { nome: cliente(), cpf: '', telefone: f.tel, email: '', profissao: pick(['Vendedora', 'Motorista', 'Auxiliar administrativo', 'Pedreiro', 'Técnica de enfermagem']), rendaFormal: pick([1800, 2400, 3000]), rendaInformal: 0, renda: pick([1800, 2400, 3000]), civil: 'Solteiro(a)', mais3: 'nao', dep: 'nao' },
      conjuge: null, imovel: { empreendimento: empNome(), valor: 189900 }, obs: '', docs: [], corretorUid: c.uid, corretorNome: c.nome, equipe: c.equipe, enviada: st !== 'rascunho', criadoEm: ts(d, 10), enviadaEm: ts(d, 10, 30), status: st,
      msgs: [{ texto: 'Pasta enviada para análise.', papel: 'corretor', sistema: true, uid: c.uid, nome: c.nome, em: ts(d, 10, 30) }], ultimo: { em: ts(d, 10, 30), uid: c.uid, texto: 'Pasta enviada para análise.' }, vistoPor: {}, atualizadoEm: ts(d, 11) };
    if (st === 'pendencia') a.pendencia = 'Falta o comprovante de residência atualizado.';
    if (['aprovada', 'reprovada'].includes(st)) { a.respondidaEm = ts(d, 16); a.resultado = st === 'aprovada' ? { financiado: 152000, subsidio: 25000, parcela: 690, prazo: 420, taxa: 5.5, validade: iso(dia(150)), condicao: '', obs: '', restricao: false, por: 'u_ger', em: ts(d, 16) } : { financiado: 0, subsidio: 0, parcela: 0, prazo: 0, taxa: 0, validade: '', condicao: '', obs: 'Renda não comprovada.', restricao: false, por: 'u_ger', em: ts(d, 16) }; }
    put('analises/an' + (i + 1), a);
  });

  // ---------- configurações ----------
  put('config/app', CONFIG);
  put('fin_config/geral', FIN);
  put('loja/l1', { nome: 'Vale-almoço', pts: 200, qtd: 10, foto: '', ativo: true, atualizadoEm: inicio });
  put('loja/l2', { nome: 'Folga extra', pts: 500, qtd: 3, foto: '', ativo: true, atualizadoEm: inicio });
  put('loja/l3', { nome: 'Fone bluetooth', pts: 800, qtd: 2, foto: '', ativo: true, atualizadoEm: inicio });
  return { docs: DB, contas };
}
const CONFIG = {"bolsaoMinLig": 3, "bolsaoVoltaHoras": 0, "pontosSdr": {"carta": null, "docs": null, "vFalta": null, "docGeral": 5, "vendaInd": null, "vConfirmada": null, "ligacao": null, "vRealizada": null, "prospecto": null, "presenca": null, "presencaTarde": null, "docsAnexados": null, "agendSdr": null, "agendSdrReal": 30, "ausencia": null, "recrutamento": null, "funil": null, "venda": null, "vPendente": null, "docSdr": null, "indicacao": null, "vendaAssinada": null}, "bolsaoOrdem": "antigos", "momentoLigacao": {"lote": 10, "msg": "O bolsão abriu agora. Pegue seus contatos e ligue!", "titulo": "HORA DA LIGAÇÃO", "ativo": true, "dias": [1, 2, 3, 4, 5, 6], "intervalo": 2, "horarios": [{"qtd": 60, "h": "10:30"}, {"qtd": 60, "h": "14:30"}], "toque": "sirene"}, "bonusVisitas": {"soFeirao": false, "quem": "corretores", "ativo": false, "exigeCarta": false, "meta": 0, "saqueNome": "", "modo": "por_visita", "saqueFone": "", "valor": 0, "premio": 0, "faixas": [{"valor": 100, "min": 10}, {"min": 20, "valor": 250}, {"valor": 400, "min": 30}], "construtora": ""}, "indPedido": {"dias": [1, 15, 30, 90], "msg": "Oi, {cliente}! Aqui é {corretor}. Passando para saber como você está com a casa nova. Se você conhece alguém que também quer sair do aluguel, me passa o contato? Vou cuidar com o mesmo carinho que cuidei de você.", "janela": 20, "ativo": true}, "migrVolta224": true, "migrAus132": true, "metasDia": {"pessoas": {}, "atualizadoPor": "", "padrao": {"vr": 2, "lig": 30, "vm": 2, "docs": 3}, "sdr": {"lig": 50, "docs": 5, "vm": 3, "vr": 3}, "atualizadoEm": 1792163615873}, "bzEtapas": [{"fim": true, "visita": true, "k": "agendou", "n": "Agendou visita"}, {"fim": true, "k": "acompanhando", "n": "Acompanhando"}, {"fim": true, "n": "Conversando", "k": "conversando"}, {"fim": false, "k": "retornar", "n": "Retornar depois"}, {"fim": true, "k": "sem_interesse", "n": "Sem interesse"}, {"n": "Não atende", "fim": true, "k": "nao_atende", "volta": true, "insistir": true}, {"fim": true, "k": "numero_errado", "n": "Número errado"}, {"fim": true, "n": "Já comprou", "k": "comprou"}], "checkin": {"local": {"lat": -7.12, "lng": -34.86, "prec": 30}, "raio": 150, "dias": [1, 2, 3, 4, 5, 6], "hora": "09:00"}, "atualizadoEm": 1796060024988, "pontos": {"docSdr": 0, "vRealizada": 15, "agendSdr": 0, "carta": 10, "funilHora": 18, "ausenciaAntes": 0, "vPendente": 2, "ligMinutos": 0, "ausenciaDesde": "2026-10-07", "docsAnexados": 10, "tardeHora": 13, "docGeral": 5, "ligacao": 2, "vendaAssinada": 50, "vFalta": 0, "docs": 5, "prospecto": 0, "funil": 0, "ausencia": -15, "atraso": 0, "presencaTarde": 0, "atrasoTol": 0, "indicacao": 2, "vendaInd": 50, "vConfirmada": 5, "agendSdrReal": 0, "tardeDesde": "2026-10-22", "ligBloco": 10, "recrutamento": 0, "presencaDesde": "2026-10-21", "presenca": 2, "recontato": 0, "ligLimite": 0, "venda": 25}, "anjoCk": {"desde": "2026-11-11", "ativo": true, "por": "", "em": 1794430769108}, "abasOcultas": {"adm": [], "marketing": [], "corretor": ["simulador", "whatsapp", "calendario", "analises", "relatorios"], "coordenador": ["simulador", "funil", "whatsapp", "analises", "sorteio"], "sdr": ["simulador"], "anjo": ["simulador", "funil", "whatsapp", "calendario", "analises", "relatorios"]}, "bolsaoDisparo": {"intervalo": 15, "paradoPor": "", "qtd": 10, "max": 20, "ativo": false}, "migrLig120": true, "bolsaoBloqueados": [], "abasLiberadas": {"marketing": [], "adm": [], "corretor": ["assistente"], "anjo": ["assistente", "desempenho", "corretores"], "sdr": ["cartas", "avaliacoes"], "coordenador": ["assistente"]}, "anjoVenda": {"valor": 50, "ativo": false, "desde": "2026-10-01"}};
const FIN = {"imp157": true, "diasUteis": {"2026-12": 15}, "construtoras": [{"diasRestante": 30, "nome": "Construtora Alfa", "pctAdiant": 50, "obs": "", "diasAdiant": 15, "tipo": "adiantamento"}, {"obs": "", "tipo": "integral", "diasRestante": 30, "pctAdiant": 0, "nome": "Construtora Beta", "diasAdiant": 0}, {"diasAdiant": 0, "tipo": "integral", "diasRestante": 30, "obs": "", "nome": "Construtora Gama", "pctAdiant": 0}], "passagem": 5.45, "sabado": false, "pctImposto": 15.7};
