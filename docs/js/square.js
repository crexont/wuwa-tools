// square.js — 명조 툴즈 v6.0: 스퀘어 업(주사위 게임) 도감 탭
// 상대(필드 효과 · HP · 드롭) · 주사위 · 소장품 · 휘장. 드롭과 얻는 곳은 눌러서 서로 오간다. 데이터는 square-data.js.
import { esc, fmtInt } from './util.js';
import { DICE, CURIOS, EMBLEMS, OPPONENTS } from './square-data.js';

const $ = (id) => document.getElementById(id);
const tabs = $('sqTabs');
const list = $('sqList');
const search = $('sqSearch');

const level = (m) => (m.level ? `운명 레벨 ${m.level}` : '');
const STEPS = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ'];
const lines = (desc) => desc.split(' / ').map((t) => `<p>${esc(t)}</p>`).join('');
const idOf = new Map([...DICE, ...CURIOS, ...EMBLEMS, ...OPPONENTS].map((x) => [x.name, x.id]));
const icon = (name) => `<img class="sq-icon" src="./img/square/${idOf.get(name)}.webp" alt="" loading="lazy" decoding="async">`;
const link = (tab, name) => `<button type="button" class="sq-link" data-go="${tab}" data-name="${esc(name)}">${icon(name)}<span>${esc(name)}</span></button>`;

// 얻는 곳: 상대의 드롭을 거꾸로 찾는다
const sources = (name) => OPPONENTS.flatMap((o) => o.matches.filter((m) => m.drops?.includes(name)).map((m) => ({ npc: o.name, tier: o.tier, mode: m.mode })));
const itemTab = (name) => (DICE.some((x) => x.name === name) ? 'dice' : CURIOS.some((x) => x.name === name) ? 'curio' : 'emblem');

function sourceHtml(x) {
  const rows = sources(x.name).map(({ npc, tier, mode }) => `<li>${link('opponent', npc)}<span>${STEPS[tier - 1]}단계 ${mode}</span></li>`);
  if (x.start) rows.unshift('<li>처음부터 가지고 있어요</li>');
  return `<ul class="sq-from">${rows.join('') || '<li>얻는 곳이 확인되지 않았어요</li>'}</ul>`;
}

const card = (title, tag, body) => `
  <article class="gd-card sq-card">
    <div class="gd-card-head">${icon(title)}<div class="gd-card-title"><strong>${esc(title)}</strong></div>${tag ? `<span class="sq-tag">${tag}</span>` : ''}</div>
    ${body}
  </article>`;

function opponentCard(o) {
  const rows = o.matches.map((m) => {
    // 대결의 hp는 단계가 아니라 나올 수 있는 HP 목록이라 범위로 적는다
    const hp = m.mode === '대결' ? `${fmtInt(m.hp[0])}부터 ${fmtInt(m.hp.at(-1))}까지` : m.hp.map(fmtInt).join(' + ');
    const reward = m.drops ? m.drops.map((n) => link(itemTab(n), n)).join('') : '<span>주사위, 소장품, 휘장은 없어요</span>';
    return `<li><p><b>${m.mode}</b><span>${m.level ? `${level(m)}, ` : ''}HP ${hp}</span></p>${m.mode === '대결' ? '' : `<div class="sq-reward"><small>보상</small><div>${reward}</div></div>`}</li>`;
  }).join('');
  return card(o.name, o.ranked ? '랭크 상대' : '', `
    <div class="sq-env">${o.env ? `<b>${esc(o.env.name)}</b>${lines(o.env.desc)}` : '<p>필드 효과가 없어요</p>'}</div>
    <ul class="sq-matches">${rows}</ul>`);
}

const itemCard = (x, tag = '') => card(x.name, tag, `
  <div class="sq-desc">${lines(x.desc)}${x.odds ? `<ol class="sq-odds" aria-label="눈마다 나올 확률">${x.odds.map((p, i) => `<li><b>${i + 1}</b>${p}%</li>`).join('')}</ol>` : ''}</div>
  ${sourceHtml(x)}`);

// 휘장 설명은 단계마다 앞 단계 내용을 되풀이하므로, 2단계부터는 달라진 줄만 보여준다 (끝 마침표 차이는 무시)
const split = (desc) => desc.split(' / ').map((t) => t.replace(/\.$/, ''));
function emblemCard(x) {
  const levels = x.levels.map((l, i) => {
    const before = i ? split(x.levels[i - 1].desc) : [];
    const changed = split(l.desc).filter((t) => !before.includes(t)).join(' / ');
    return `<div class="sq-level"><b>${i + 1}단계<small>운명 레벨 ${l.need}${i ? '부터 달라지는 점' : '부터'}</small></b><div>${lines(changed)}</div></div>`;
  }).join('');
  // 같은 주사위 2개는 한 줄로 묶어 ×2
  const dice = [...new Set(x.build.dice)].map((n) => { const c = x.build.dice.filter((y) => y === n).length; return `<li>${link('dice', n)}${c > 1 ? `<span>×${c}</span>` : ''}</li>`; });
  const build = `<div class="sq-build"><b>게임 추천 세팅</b><p>${esc(x.build.desc)}</p><ul>${[...dice, ...x.build.curios.map((n) => `<li>${link('curio', n)}</li>`)].join('')}</ul></div>`;
  return card(x.name, '', `${levels}${build}${sourceHtml(x)}`);
}

const byEmblem = (items) => EMBLEMS.slice(1).map((e) => [e.name, items.filter((x) => x.emblem === e.name)]);
const TABS = [
  { id: 'opponent', label: '상대', card: opponentCard, hint: '상대마다 필드 효과가 달라요. 대부분 나한테도 적용되니 싸우기 전에 확인하세요. 대결은 어려움까지 이기면 열리는 병뚜껑 내기예요. 보상은 처음 이겼을 때 받는 주사위, 소장품, 휘장만 적었어요. 운명 레벨은 게임과 1 정도 다를 수 있어요.',
    groups: STEPS.map((t, i) => [`${t}단계`, OPPONENTS.filter((o) => o.tier === i + 1)]) },
  { id: 'dice', label: '주사위', card: (x) => itemCard(x, `${x.legendary ? '전설, ' : ''}최대 ${x.max}개`), hint: '게임 도감처럼 어울리는 휘장별로 묶었어요. 다른 휘장에도 낄 수 있어요. 주사위는 6개를 끼고, 전설은 그중 1개까지만 돼요.',
    groups: [['기본', DICE.filter((x) => !x.emblem)], ...byEmblem(DICE)] },
  { id: 'curio', label: '소장품', card: (x) => itemCard(x), hint: '게임이 추천하는 휘장별로 묶었어요. 다른 휘장에도 낄 수 있어요. 소장품 칸은 운명 레벨 1에서 1개, 4에서 2개, 6에서 3개예요.',
    groups: byEmblem(CURIOS) },
  { id: 'emblem', label: '휘장', card: emblemCard, hint: '휘장은 1개만 낄 수 있고, 운명 레벨 4와 6에서 단계가 올라요. 추천 세팅은 소장품이 3개라 운명 레벨 6부터 다 낄 수 있어요.', groups: [['휘장', EMBLEMS]] },
];

// 검색: 이름 · 효과 · 드롭 · 얻는 곳. 띄어쓰기와 낫표는 무시한다
const norm = (t) => t.toLowerCase().replace(/[\s「」]/g, '');
const textOf = new Map(TABS.flatMap((t) => t.groups.flatMap(([, items]) => items)).map((x) => [x, norm([
  x.name, x.desc, x.emblem, ...(x.build?.dice ?? []), ...(x.build?.curios ?? []), x.env?.name, x.env?.desc, ...(x.levels ?? []).map((l) => l.desc),
  ...(x.matches ?? []).flatMap((m) => m.drops ?? []), ...sources(x.name).map((s) => s.npc),
].filter(Boolean).join('|'))]));

let current = 'opponent';
let only = null;   // 링크로 왔을 때는 그 이름 하나만 ("보라 주사위"에 "연보라 주사위"가 딸려 오지 않게)

function render() {
  const q = norm(search.value);
  const found = TABS.map((t) => t.groups.map(([name, items]) => [name, items.filter((x) => (only && t.id === current ? x.name === only : textOf.get(x).includes(q)))]).filter(([, items]) => items.length));
  tabs.innerHTML = TABS.map((t, i) => `<button type="button" class="role-tab${t.id === current ? ' is-on' : ''}" data-id="${t.id}" aria-pressed="${t.id === current}">${t.label}<span>${found[i].reduce((n, [, items]) => n + items.length, 0)}</span></button>`).join('');
  const at = TABS.findIndex((t) => t.id === current);
  $('sqHint').textContent = TABS[at].hint;
  list.innerHTML = found[at].map(([name, items]) => `
    <section class="gd-group">
      <h4 class="role-group-head">${name}<span>${items.length}</span></h4>
      <div class="gd-cards">${items.map(TABS[at].card).join('')}</div>
    </section>`).join('') || '<p class="gd-pick">이 분류에는 찾는 내용이 없어요. 숫자가 0이 아닌 다른 분류를 눌러 보세요.</p>';
}

function open(id) {
  current = id;
  render();
  tabs.querySelector('.is-on').focus({ preventScroll: true });   // 다시 그리면 누른 버튼이 사라지므로
}

if (tabs && list && search) {
  tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) { only = null; open(b.dataset.id); } });
  search.addEventListener('input', () => { only = null; render(); });
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    search.value = only = b.dataset.name;
    open(b.dataset.go);
    $('squarePage').scrollIntoView({ block: 'start' });
  });
  render();
}
