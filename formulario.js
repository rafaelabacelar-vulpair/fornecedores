/* Não funciona dentro de outra página, para ninguém sobrepor o formulário em um site falso. */
if (window.top !== window.self) { document.documentElement.innerHTML = ''; throw new Error('Abra o formulário direto pelo link recebido.'); }
/* Vulp Air · Formulário de fornecedores 2027.
   O link individual traz a versão do pedido em ?v= e os dados depois do #, que o navegador não envia ao servidor:
   f = código do fornecedor, c = CNPJ, n = nome, p = prazo. Nada aqui é confiável para a planilha: ela confere tudo de novo. */
var INI = (function () {
  var q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1)), v = q.get('v'), c = (h.get('c') || '').toUpperCase(), p = h.get('p') || '';
  return { versao: v === 'pagamento' || v === 'fisica' ? v : 'completo', token: /^[0-9a-f-]{36}$/.test(h.get('f') || '') ? h.get('f') : '',
    cnpj: /^[0-9A-Z]{12}[0-9]{2}$/.test(c) ? c.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, '$1.$2.$3/$4-$5') : '', nome: (h.get('n') || '').slice(0, 80), prazo: /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(p) ? p : '' };
})();
/* Quem tem vários CNPJs pode abrir outro link na mesma aba. Sem recarregar, o formulário ficaria com os dados do anterior. */
window.addEventListener('hashchange', function () { location.reload(); });
var OPS = {
  regime: ['Simples Nacional', 'MEI', 'Lucro Presumido', 'Lucro Real', 'Outro (imune, isenta, cooperativa)'],
  regular: ['Sim', 'Não', 'Não sei informar'],
  documentos: ['NF-e (produto)', 'NFS-e (serviço)', 'CT-e (transporte)', 'Fatura', 'Nota de débito', 'Recibo', 'Não emito documento fiscal'],
  pronta: ['Sim, já estamos prontos', 'Estamos em adaptação', 'Ainda não', 'Não sei informar'],
  pagamento: [['Pix', 'Chave da empresa'], ['Transferência bancária', 'Conta da empresa'], ['Somente boleto', 'Sem segunda forma']]
};
var $ = function (id) { return document.getElementById(id); };
var V = INI.versao || 'completo', PF = V === 'fisica', TOTAL = V === 'completo' ? 4 : 3;
if (PF) OPS.pagamento = [['Pix', 'Sua chave'], ['Transferência bancária', 'Sua conta']];
var form = $('form'), etapa = 1, maior = 1, enviando = false;

Object.keys(OPS).forEach(function (g) {
  var fs = form.querySelector('[data-grupo=' + g + ']'), multi = fs.hasAttribute('data-multi'), caixa = fs.querySelector('.ops');
  OPS[g].forEach(function (o) {
    var v = [].concat(o), l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
    l.className = 'op'; i.type = multi ? 'checkbox' : 'radio'; i.name = g; i.value = v[0]; s.textContent = v[0];
    if (v[1]) { var m = document.createElement('small'); m.textContent = v[1]; s.appendChild(m); }
    l.appendChild(i); l.appendChild(s); caixa.appendChild(l);
  });
});
'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ').forEach(function (u) { $('uf').add(new Option(u, u)); });

function limpa(v) { return String(v || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); }
function cnpjOk(v) {
  var c = limpa(v); if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(c) || /^(.)\1{13}$/.test(c)) return false;
  function d(b) { var s = 0, p = 2; for (var i = b.length - 1; i >= 0; i--) { s += (b.charCodeAt(i) - 48) * p; p = p === 9 ? 2 : p + 1; } var r = s % 11; return r < 2 ? 0 : 11 - r; }
  var a = d(c.slice(0, 12)); return c.slice(12) === '' + a + d(c.slice(0, 12) + a);
}
function cpfOk(v) {
  var c = limpa(v); if (!/^\d{11}$/.test(c) || /^(.)\1{10}$/.test(c)) return false;
  function d(n) { var s = 0; for (var i = 0; i < n; i++) s += c[i] * (n + 1 - i); return s * 10 % 11 % 10; }
  return d(9) === +c[9] && d(10) === +c[10];
}
function docOk(v) { return PF ? cpfOk(v) : cnpjOk(v); }
function mascara(v) {
  if (PF) return v.replace(/\D/g, '').slice(0, 11).replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(.{7})(\d)/, '$1.$2').replace(/^(.{11})(\d)/, '$1-$2');
  var c = limpa(v).slice(0, 14); return c.replace(/^(.{2})(.)/, '$1.$2').replace(/^(.{6})(.)/, '$1.$2').replace(/^(.{10})(.)/, '$1/$2').replace(/^(.{15})(.)/, '$1-$2');
}
function marcado(g) { var e = form.querySelector('input[name=' + g + ']:checked'); return e ? e.value : ''; }
function marcados(g) { return [].map.call(form.querySelectorAll('input[name=' + g + ']:checked'), function (e) { return e.value; }); }
function emiteServico() { return marcados('documentos').indexOf('NFS-e (serviço)') >= 0; }
function emailOk(v) { return /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(v.trim()); }

function ajustar() {
  $('dMunicipio').hidden = !emiteServico();
  $('qRegular').hidden = marcado('regime') !== 'Simples Nacional';
  var p = marcado('pagamento');
  $('dPix').hidden = p !== 'Pix'; $('dTed').hidden = p !== 'Transferência bancária'; $('dTitular').hidden = !p || p === 'Somente boleto';
}
form.addEventListener('change', function (e) {
  if (e.target.name === 'documentos' && e.target.checked) {
    var nada = 'Não emito documento fiscal';
    form.querySelectorAll('input[name=documentos]').forEach(function (i) { if ((e.target.value === nada) !== (i.value === nada)) i.checked = false; });
  }
  if (e.target.id === 'tipoPix' && !$('chavePix').value && (e.target.value === 'CNPJ' || e.target.value === 'CPF')) $('chavePix').value = $('cnpj').value;
  ajustar();
});
form.addEventListener('input', function (e) {
  /* O erro some ao digitar. Se sumisse só ao sair do campo, o botão mudaria de lugar no meio do clique. */
  var c = e.target.closest('.campo'); if (c) c.classList.remove('ruim');
  if (e.target.id === 'cep') e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2');
  if (e.target.id === 'cnpj') { var fim = e.target.selectionStart === e.target.value.length; if (fim) e.target.value = mascara(e.target.value); buscar(); }
});

/* Preenche o endereço com os dados públicos do CNPJ. Se a consulta falhar, a pessoa digita normalmente. */
var consultado = '';
function buscar() {
  var c = limpa($('cnpj').value); if (PF || !cnpjOk(c) || c === consultado) return; consultado = c;
  if (!window.fetch) return;
  $('cnpjDica').textContent = 'Buscando os dados públicos do CNPJ…';
  fetch('https://brasilapi.com.br/api/cnpj/v1/' + c).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    if (limpa($('cnpj').value) !== c) return;
    var por = { razao: d.razao_social, fantasia: d.nome_fantasia, cep: String(d.cep || '').replace(/\D/g, '').padStart(8, '0').replace(/^(\d{5})(\d{3})$/, '$1-$2'),
      logradouro: [d.descricao_tipo_de_logradouro, d.logradouro].filter(Boolean).join(' '), numero: d.numero, complemento: d.complemento, bairro: d.bairro, cidade: d.municipio, uf: d.uf };
    if (!d.cep) por.cep = '';
    Object.keys(por).forEach(function (k) { if (por[k] && (!$(k).value || $(k).dataset.auto)) { $(k).value = por[k]; $(k).dataset.auto = 1; $(k).closest('.campo').classList.remove('ruim'); } });
    $('cnpjDica').textContent = 'Preenchemos com os dados públicos do CNPJ. Confira e corrija o que mudou.';
  }).catch(function () { $('cnpjDica').textContent = ''; });
}

function visivel(el) { return !el.closest('[hidden]'); }
function validar(n) {
  var sec = form.querySelector('section[data-e="' + n + '"]'), primeiro = null;
  sec.querySelectorAll('.campo').forEach(function (c) {
    c.classList.remove('ruim');
    if (!visivel(c)) return;
    var msg = '', g = c.dataset.grupo, i = c.querySelector('[data-req]');
    if (g) { if (!marcados(g).length) msg = c.dataset.req; }
    else if (c.id === 'dTitular') { if (!$('titular').checked) msg = 'A chave ou a conta precisa estar no ' + (PF ? 'seu CPF' : 'CNPJ da empresa') + '. Confirme para continuar.'; }
    else if (i) {
      var v = i.value.trim(), bom = !!v;
      if (i.id === 'cnpj') bom = docOk(v);
      if (i.id === 'cep') bom = v.replace(/\D/g, '').length === 8;
      if (i.id === 'email') bom = emailOk(v);
      if (i.id === 'telefone') bom = v.replace(/\D/g, '').length >= 10;
      if (i.id === 'chavePix' && bom) { var t = $('tipoPix').value; bom = t === 'CNPJ' || t === 'CPF' ? docOk(v) : t === 'E-mail' ? emailOk(v) : t === 'Telefone' ? v.replace(/\D/g, '').length >= 10 : t === 'Chave aleatória' ? /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v) : true; }
      if (!bom) msg = i.dataset.req;
    }
    var alvo = c.querySelector('input,select');
    if (msg) { c.classList.add('ruim'); c.querySelector('.erro').textContent = msg; alvo.setAttribute('aria-invalid', 'true'); primeiro = primeiro || alvo; } else if (alvo) alvo.removeAttribute('aria-invalid');
  });
  if (primeiro) primeiro.focus();
  return !primeiro;
}
function ir(n, foco) {
  etapa = n; maior = Math.max(maior, n);
  form.querySelectorAll('section[data-e]').forEach(function (s) { s.hidden = +s.dataset.e !== n; });
  [].forEach.call($('etapas').children, function (li, i) {
    li.className = i + 1 === n ? 'on' : i + 1 < n ? 'ok' : ''; var b = li.firstElementChild;
    b.disabled = i + 1 > n; if (i + 1 === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  $('voltar').hidden = n === 1; $('seguir').textContent = n === TOTAL ? 'Enviar cadastro' : 'Continuar'; $('falha').hidden = true;
  ajustar();
  if (foco) { form.querySelector('section[data-e="' + n + '"] h2').focus({ preventScroll: true }); $('wrap').scrollIntoView({ block: 'start' }); }
}
[].forEach.call($('etapas').children, function (li) {
  li.firstElementChild.addEventListener('click', function () { var n = [].indexOf.call($('etapas').children, li) + 1; if (n < etapa && !enviando) ir(n, true); });
});
$('voltar').addEventListener('click', function () { if (!enviando) ir(etapa - 1, true); });

form.addEventListener('submit', function (e) {
  e.preventDefault();
  if (enviando || !validar(etapa)) return;
  if (etapa < TOTAL) return ir(etapa + 1, true);
  var r = { versao: V, token: INI.token, titular: $('titular').checked, documentos: marcados('documentos') };
  form.querySelectorAll('input[type=text],input[type=email],input[type=tel],input[type=date],select').forEach(function (i) { r[i.name] = i.value.trim(); });
  ['regime', 'regular', 'pronta', 'pagamento'].forEach(function (g) { r[g] = marcado(g); });
  if (!emiteServico()) r.municipio = '';
  enviando = true; $('seguir').disabled = $('voltar').disabled = true; $('seguir').textContent = 'Enviando…'; $('falha').hidden = true;
  enviar(r).then(function (x) { if (x && x.ok) concluir(x, r); else falhou((x && x.erros) || []); }, function () { falhou([]); });
});
/* A página conhece só este endereço. Ele aceita o envio e não devolve nenhuma resposta gravada. */
var ENDERECO = 'https://kqatzgclcxrkibvywigo.supabase.co/functions/v1/fornecedores2027';
function enviar(r) {
  var corta = new AbortController(), t = setTimeout(function () { corta.abort(); }, 30000);
  return fetch(ENDERECO, { method: 'POST', signal: corta.signal, credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'enviar', dados: r }) })
    .then(function (x) { if (!x.ok) throw new Error(x.status); return x.json(); }).finally(function () { clearTimeout(t); });
}
function falhou(erros) {
  enviando = false; $('seguir').disabled = $('voltar').disabled = false; $('seguir').textContent = 'Enviar cadastro';
  var f = $('falha'); f.innerHTML = '<b>Não conseguimos enviar.</b> Suas respostas continuam aqui. ' + (erros.length ? 'Confira:' : 'Verifique a internet e tente de novo.');
  if (erros.length) { var ul = document.createElement('ul'); erros.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); }); f.appendChild(ul); }
  f.hidden = false;
}
function concluir(x, r) {
  $('prot').textContent = x.protocolo; form.hidden = $('etapas').hidden = true;
  $('fim').hidden = false; $('fim').querySelector('h2').focus({ preventScroll: true }); window.scrollTo(0, 0);
}

/* O pedido só de pagamento e o de pessoa física têm três etapas e menos campos. */
if (V !== 'completo') {
  var passos = $('etapas').children, sec = form.querySelectorAll('section[data-e]');
  passos[1].remove(); sec[1].dataset.e = 0; sec[2].dataset.e = 2; sec[3].dataset.e = 3;
  passos[1].querySelector('i').textContent = 2; passos[2].querySelector('i').textContent = 3; $('etapas').classList.add('curta');
  form.querySelectorAll('[data-v]').forEach(function (c) { c.hidden = c.dataset.v.split(' ').indexOf(V) < 0; });
  var rotulo = function (n, t) { passos[n].querySelector('button').lastChild.textContent = t; };
  var topo = function (s, h, p) { s.querySelector('h2').textContent = h; s.querySelector('.abre').textContent = p; };
  if (V === 'pagamento') {
    document.querySelector('.topo h1').textContent = 'Atualização dos dados de pagamento';
    $('chamada').textContent = 'A Vulp Air solicita uma forma de pagamento alternativa, para uso quando o boleto não for recebido.';
    ['cep', 'logradouro', 'numero', 'complemento', 'bairro', 'cidade', 'uf'].forEach(function (k) { $(k).closest('.campo').hidden = true; });
    topo(sec[0], 'Identificação da empresa', 'Informe o CNPJ que emite as notas para a Vulp Air (antiga Colortel).');
    topo(sec[3], 'Responsável pelo preenchimento', 'Informe o contato da empresa para assuntos de pagamento.');
  } else {
    document.querySelector('.topo h1').textContent = 'Atualização dos dados cadastrais e bancários';
    $('chamada').textContent = 'As informações serão usadas no cadastro de fornecedores e nos pagamentos da Vulp Air (antiga Colortel).';
    rotulo(0, 'Cadastro'); rotulo(2, 'Contato');
    $('rCnpj').textContent = 'CPF'; $('cnpj').dataset.req = 'Confira o CPF.'; $('cnpj').maxLength = 14; $('cnpj').inputMode = 'numeric';
    $('rRazao').textContent = 'Nome completo'; $('razao').dataset.req = 'Informe o nome completo.'; $('razao').autocomplete = 'name';
    $('oDoc').textContent = 'CPF'; $('rPagamento').textContent = 'Como você prefere receber?'; form.querySelector('[data-grupo=pagamento] .ops').classList.remove('tres');
    $('rTitular').textContent = 'Confirmo que a chave ou a conta está no meu CPF.';
    topo(sec[0], 'Dados cadastrais', 'Informe os seus dados e o seu endereço.');
    topo(sec[2], 'Dados bancários', 'Informe a chave Pix ou a conta bancária para os pagamentos.');
    topo(sec[3], 'Contato', 'Informe o e-mail e o telefone para contato.');
  }
}

if (INI.prazo) $('chamada').textContent += ' Prazo para preenchimento: ' + INI.prazo + '.';
if (INI.cnpj) { $('cnpj').value = INI.cnpj; $('razao').value = INI.nome; $('razao').dataset.auto = 1; buscar(); }
ir(1);
