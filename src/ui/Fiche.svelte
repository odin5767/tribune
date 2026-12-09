<script lang="ts">
  // Fenêtre de la fiche d'un joueur (le nôtre ou celui d'un autre club, d'un club étranger, libre) : identité, badges, intérêt du
  // joueur, chiffres, attributs ; pour les nôtres, saison, historique, progression, blessures. Boutons : prolonger, imposer ou
  // laisser le coach décider, liste des transferts, négocier (mercato ouvert), fermer (ou clic à côté). Portage fidèle de
  // sheetHTML() et intHTML() de ui.js (même HTML, vérifié par tests/onglets.mjs). Gestes de ui.js : ctx.renew,
  // ctx.imposerTitulaire, ctx.listeTransferts, ctx.negotiate, ctx.fermerFiche.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H;

  // Relu à chaque render() ; des copies et des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, sh = H.sheet(), cid = sh.cid as string | null, own = !cid, p0 = own ? H.S(sh.id) : H.findP(cid, sh.id);
    if (!p0) return null;
    const p = { ...p0 }, mx = Math.max(80, ...(p.h || []).map((x: any) => x[1]), p.pe);
    const I = !own && cid && cid !== 'ME' ? H.interest(p0, cid) : null;
    return {
      p, own, cid, face: H.portrait(p0, 72), rn: H.rn(p0), r2: p.r2 ? H.ROLES[p.r2][1].toLowerCase() : '',
      from: !own ? ' · ' + (cid === 'ABR' ? p.club : cid === 'FREE' ? 'libre' : H.clubName(cid)) : p.from ? ' · arrivé de ' + p.from : '',
      xi: own && H.xiIds().has(p.id), forced: G.forced === p.id, intl: !!H.intl(p0),
      I: I ? { s: I.s, lc: H.intLbl(I.s), why: I.why.map((w: any) => [...w]) } : null,
      ntc: H.ntc(p.r), val: p.loan ? 'Prêt' : ctx.money(H.val(p0)), w: ctx.money(p.w),
      at: (H.attrs(p0) as [string, number][]).map(([k, v]) => ({ n: H.ATN[k], v, st: v >= p.r + 5 ? 'background:var(--ok)' : v <= p.r - 12 ? 'opacity:.35' : '' })),
      moy: own ? H.moy(p0) : '', ln: (p.ln || []).map((n: number) => String(n).replace('.', ',')).join(' · ') || '—',
      sh: (p.sh || []).map((x: any) => ({ ...x, m: x.m == null ? '—' : String(x.m).replace('.', ',') })),
      h: (p.h || []).map(([se, r]: [number, number]) => ({ se, r, w: r / mx * 100 })), ih: (p.ih || []).slice(0, 8).map((x: any) => ({ ...x })),
      win: !!H.win(),
    };
  });
  const why = (k: string) => k === '+' ? 'ok' : k === '-' ? 'ko' : '';
</script>

{#if V}{@const p = V.p}
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="ov" onclick={e => { if (e.target === e.currentTarget) ctx.fermerFiche(); }}><div class="modal sheet" role="dialog" aria-label="Fiche de {p.n}"><div class="tc" style="gap:14px">{@html V.face}<h2>{p.n}</h2></div>
  <div class="hint">{V.rn}{V.r2 ? ' · aussi ' + V.r2 : ''} · {p.age} ans{p.nat ? ' · ' + p.nat : ''}{p.aca ? ' · formé au club' : ''}{V.from}</div>
  <div style="margin-top:6px">{#if V.xi}<span class="tag t-xi">Titulaire</span> {/if}{#if V.forced}<span class="tag t-ct">Titularisation imposée</span> {/if}{#if p.tl}<span class="tag t-ct">En vente</span> {/if}{#if p.inj}<span class="tag t-inj">Blessé {p.inj} sem.</span> {/if}{#if V.intl}<span class="tag">International</span>{/if}</div>
  {#if V.I}<div class="intr"><div class="row"><span><b>Intérêt du joueur : <span class={V.I.lc[1]}>{V.I.lc[0]}</span></b></span><div class="bar" style="flex:1;max-width:200px"><i style="width:{V.I.s}%;background:{V.I.s >= 55 ? 'var(--ok)' : V.I.s >= 40 ? '#d69e2e' : 'var(--ko)'}"></i></div></div><ul class="why">{#each V.I.why as [k, t]}<li class={why(k)}>{k === '=' ? '•' : k} {t}</li>{/each}</ul></div>{/if}
  <div class="kv"><div>Note<b class={V.ntc}>{p.r}</b></div><div>Potentiel estimé<b>{p.age < 26 ? '~' + p.pe : '—'}</b></div><div>Valeur<b>{V.val}</b></div><div>Contrat<b>{p.ct} an{p.ct > 1 ? 's' : ''}</b></div><div>Salaire brut<b>{V.w}</b></div>{#if V.own}<div>Forme · moral<b>{Math.round(p.fit)} % · {Math.round(p.mor)}</b></div>{/if}</div>
  <h3 style="font-size:20px;margin:6px 0">Attributs</h3><div class="prog">{#each V.at as a}<span>{a.n}</span><i style="width:{a.v}%;{a.st}"></i><b>{a.v}</b>{/each}</div>
  {#if V.own}<h3 style="font-size:20px;margin:16px 0 6px">Saison</h3><div class="kv"><div>Matchs<b>{p.mj}</b></div><div>Buts<b>{p.g}</b></div><div>Passes déc.<b>{p.pd || 0}</b></div><div>Note moyenne<b>{V.moy}</b></div><div>Cartons<b>{p.cj || 0} J · {p.cr || 0} R</b></div><div>Dernières notes<b style="font-size:16px;font-family:Barlow;font-weight:700">{V.ln}</b></div></div>
  {#if V.sh.length}<table><thead><tr><th>Saison</th><th>Division</th><th>M</th><th>B</th><th>PD</th><th>Moy.</th></tr></thead><tbody>{#each V.sh as x}<tr><td>{x.s}</td><td>{x.d}</td><td>{x.mj}</td><td>{x.g}</td><td>{x.pd}</td><td>{x.m}</td></tr>{/each}</tbody></table>{/if}
  <h3 style="font-size:20px;margin:16px 0 6px">Progression</h3><div class="prog">{#each V.h as x}<span>Saison {x.se}</span><i style="width:{x.w}%"></i><b>{x.r}</b>{/each}</div>
  <h3 style="font-size:20px;margin:16px 0 6px">Blessures</h3>{#each V.ih as x}<div class="row"><span>{x.d} · {x.it}{x.re ? ' (rechute)' : ''}</span><span class="r">{x.w} sem.</span></div>{:else}<p class="hint">Aucune blessure au club.</p>{/each}{/if}
  <div class="next">{#if V.own && !p.loan}{#if p.ct <= 2}<button data-renew={p.id} onclick={() => ctx.renew(p.id)}>Prolonger</button>{/if}{#if V.forced}<button class="ghost" data-force="0" onclick={() => ctx.imposerTitulaire('0')}>Laisser le coach décider</button>{:else}<button class="ghost" data-force={p.id} disabled={!!p.inj} onclick={() => ctx.imposerTitulaire(p.id)}>Imposer sa titularisation</button>{/if}<button class="ghost" data-tl={p.id} onclick={() => ctx.listeTransferts(p.id)}>{p.tl ? 'Retirer de la liste des transferts' : 'Placer sur la liste des transferts'}</button>{/if}
  {#if !V.own && V.win}<button data-neg="{V.cid}|{p.id}" onclick={() => ctx.negotiate(V.cid!, p.id)}>Négocier</button>{/if}<button id="closeSheet" onclick={() => ctx.fermerFiche()}>Fermer</button></div></div></div>
{/if}
