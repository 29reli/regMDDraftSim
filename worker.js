/* Runs draft simulations off the main thread. */
importScripts('engine.js?v=20261223p');
let D = null, model = null, key = '';
onmessage = (ev) => {
  const m = ev.data;
  if (m.type === 'init') { model = m.model; D = DraftEngine.create(model, { prices: m.prices, opp: m.opp }); key = m.key; postMessage({ type: 'ready' }); return; }
  if (m.key !== key) { D = DraftEngine.create(model, { prices: m.prices, opp: m.opp }); key = m.key; }
  const S = D.buildState(m.cfg); let out;
  if (m.type === 'roll') out = D.rollouts(S, m.cands, m.reps, m.seed, {});
  else if (m.type === 'survival') out = D.survival(S, m.reps, m.seed, m.skip);
  else if (m.type === 'pairs') out = D.pairs(S, m.cands, m.reps, m.seed, {});
  else if (m.type === 'deep') out = D.deep(S, m.cand, m.o);
  else if (m.type === 'plan') out = D.plan(S, m.cands, m.states, m.reps, m.seed);
  else if (m.type === 'predict') out = D.predict(S, m.reps, m.seed);
  postMessage({ type: 'done', id: m.id, job: m.job, out });
};
