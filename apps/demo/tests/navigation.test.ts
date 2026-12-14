import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import ts from 'typescript';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { initialView, observeHash, skipToMain, viewFromHash } from '../src/navigation.ts';

test('former technical bookmarks resolve to the component reference', () => {
  for (const name of ['technical','library','workbench','report','compare']) assert.equal(viewFromHash('#'+name), 'technical');
  for (const hash of ['', '#case', '#unknown']) assert.equal(viewFromHash(hash), 'case');
  assert.equal(initialView(), 'case');
});

test('hash changes support navigation and cleanup without hijacking the skip link', () => {
  const events = new EventTarget();
  const location = { hash: '#workbench' };
  const target = { location, addEventListener: events.addEventListener.bind(events), removeEventListener: events.removeEventListener.bind(events) };
  const views: string[] = [];
  const stop = observeHash(target as unknown as Window, view => views.push(view));
  for (const hash of ['#report', '#compare', '#report', '#main', '#invalid']) {
    location.hash = hash; events.dispatchEvent(new Event('hashchange'));
  }
  assert.deepEqual(views, ['technical', 'technical', 'technical', 'case']);
  stop(); location.hash = '#workbench'; events.dispatchEvent(new Event('hashchange'));
  assert.equal(views.length, 4);
});

test('skip link focuses main without replacing the route used by refresh and back', () => {
  for (const view of ['case', 'technical']) {
    const history = [`#${view}`];
    let focused = false;
    const main = { focus() { focused = true; } };
    const target = { getElementById(id: string) {
      assert.equal(id, 'main');
      return main as unknown as HTMLElement;
    } };
    const click = new Event('click', { cancelable: true });
    skipToMain(click, target);
    // Model the anchor's default action; it must not add a #main entry.
    if (!click.defaultPrevented) history.push('#main');
    assert(focused);
    assert(click.defaultPrevented);
    assert.equal(history.length, 1);
    assert.equal(viewFromHash(history.at(-1)!), view, 'refresh retains the current view');
    history.push(view === 'compare' ? '#report' : '#compare');
    history.pop();
    assert.equal(viewFromHash(history.at(-1)!), view, 'back returns to the prior view');
  }
  const missing = new Event('click', { cancelable: true });
  skipToMain(missing, { getElementById: () => null });
  assert.equal(missing.defaultPrevented, false, 'keep native fallback when main is unavailable');
});

const hook = registerHooks({ load(url, context, nextLoad) {
  if (url.startsWith(new URL('../src/', import.meta.url).href) && url.endsWith('.tsx')) {
    return { format: 'module', shortCircuit: true, source: ts.transpileModule(readFileSync(new URL(url), 'utf8'), {
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText };
  }
  return nextLoad(url, context);
} });
const { App } = await import('../src/App.tsx');
hook.deregister();

test('technical bookmarks render only the short project reference', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  try {
    for (const hash of ['#technical', '#technical?packet=insufficient&response=confirm', '#workbench', '#report', '#compare', '#library']) {
      Object.defineProperty(globalThis, 'window', { configurable:true, value:{location:{hash}} });
      const html = renderToStaticMarkup(createElement(App));
      assert.match(html, /<h1>Trace the partial shipment/);
      assert.match(html, /apps\/demo\/src\/evaluator.ts/);
      assert.doesNotMatch(html, /Scenario library|The stock promise desk/);
    }
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'window', descriptor); else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('selected reply opens the stock decision and carries its consequences into the pilot', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  try {
    for (const [hash, expected, hidden] of [
      ['#case?packet=faulty', 'Packing slip', 'Can Jo trust the order status?'],
      ['#case?packet=faulty&response=follow', 'The connector would close an order with 2 lamps still open', 'The revised rule passes'],
      ['#case?packet=corrected&response=follow', 'The revised rule passes on the same records', 'The connector would close an order'],
      ['#case?packet=insufficient&response=follow', 'The missing page could contain another handoff', 'The revised rule passes'],
      ['#case?packet=faulty&response=close', 'Three pickups come first, then eight web requests', 'What would you fund?'],
      ['#case?packet=faulty&response=close&offer=3', 'Both café tables can have a loaner', 'unfilled promise'],
      ['#case?packet=corrected&response=follow&offer=6', 'Track accepted web orders that still have to wait', 'Both café tables can have a loaner'],
      ['#case?packet=insufficient&response=confirm&stock=count&offer=6', 'The café is waiting on inspection', 'Both café tables can have a loaner'],
      ['#technical?stage=stock&stock=count&offer=3', 'the café’s allocation is unknown', 'Two loaner lamps for tonight'],
    ]) {
      Object.defineProperty(globalThis, 'window', { configurable: true, value: { location: { hash } } });
      const html = renderToStaticMarkup(createElement(App));
      assert(html.includes(expected!), hash);
      assert(!html.includes(hidden!), hash);
      if (hash.startsWith('#case') && hash.includes('response=')) {
        assert.match(html, /Assign the check to packing/);
        assert.match(html, /Explore stock allocation and the sponsor decision/);
      }
    }
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'window', descriptor); else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('dispatch policy bookmarks restore the decision, consequences and next owner', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  try {
    for (const [policy, summary, risks] of [
      ['all', '4 to send · 0 to hold', 3], ['none', '0 to send · 4 to hold', 1], ['check', '1 to send · 3 to hold', 0],
    ] as const) {
      Object.defineProperty(globalThis, 'window', { configurable:true, value:{location:{hash:'#case?policy=' + policy}} });
      const html = renderToStaticMarkup(createElement(App));
      assert(html.includes(summary));
      assert.equal(html.match(/class="diagnosis caution"/g)?.length ?? 0, risks);
      assert(html.includes('Mina’s next step'));
      assert(html.includes('beyond that simpler handoff'));
      assert(html.includes('wrong notices, avoidable delays, missed callbacks'));
      assert(html.includes('href="https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/commerce.md" target="_blank" rel="noopener noreferrer"'));
      assert(html.includes('What would you fund?'));
      assert.equal(html.match(/>Inspect order evidence</g)?.length, 4);
      assert.doesNotMatch(html, /download=|href="data:/);
    }
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'window', descriptor); else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('dispatch evidence keeps all four orders on screen and earlier exercises link back to dispatch', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const visit = (hash: string) => {
    Object.defineProperty(globalThis, 'window', { configurable:true, value:{location:{hash}} });
    return renderToStaticMarkup(createElement(App));
  };
  try {
    for (const hash of ['#case?reply=close', '#case?reply=confirm', '#case?policy=check', '#case?policy=check&trace=DEMO-1042']) {
      const html = visit(hash);
      assert.doesNotMatch(html, /href="#(support|replay|technical)/);
      assert.match(html, /Dispatch outbox/);
      assert.match(html, /trace=DEMO-1042/);
    }
    const trace = visit('#case?policy=all&trace=DEMO-1052');
    assert.match(trace, /Evidence for Linden Books/);
    assert.match(trace, /4 to send · 0 to hold/);
    assert.match(trace, /DEMO-1052 · Missing shipment page/);
    assert.match(trace, /After checking revisions and coverage/);
    assert.match(trace, /Balance unknown/);
    const held = visit('#case?policy=check&reply=close');
    assert.match(held, /0 unsupported notices/);
    assert.match(held, /Nobody is assigned to call Mina/);
    const missing = visit('#case?policy=check&reply=confirm&trace=DEMO-1042&page=missing');
    assert.match(missing, /Technical · Evidence for Mina’s Café/);
    assert.match(missing, /Remove a shipment page/);
    assert.match(missing, /Jo needs to call Mina/);
    assert.match(missing, /Packing must match a complete handoff record/);
    assert.doesNotMatch(missing, /2 units still open|2 lamps awaiting handoff/);
    for (const hash of ['', '#case?reply=confirm&policy=all', '#support', '#replay', '#technical', '#case?packet=corrected&response=close']) {
      assert.doesNotMatch(visit(hash), /download=|href="data:|Download |<textarea|select and copy|through the CLI/);
    }
    assert.match(trace, /href="#case\?policy=all">Back to dispatch outbox/);
    assert.doesNotMatch(visit('#case?trace=arbitrary'), /id="trace-title"/);
    for (const hash of ['#replay', '#support', '#technical', '#workbench', '#case?packet=faulty']) {
      assert.match(visit(hash), /href="#case">Back to dispatch outbox/);
    }
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'window', descriptor); else Reflect.deleteProperty(globalThis, 'window');
  }
});

for (const [reply, known, unknown] of [
  ['close', '2 outstanding units', 'outstanding balance unresolved'],
  ['follow', 'Jo owns the callback on the 2 open units', 'The remaining quantity is unknown'],
  ['confirm', 'Packing checks the handoff for the 2 units', 'complete handoff record'],
] as const) test('arrival order and missing pages propagate to the ' + reply + ' response', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  try {
    for (const order of ['', '&arrivals=reversed']) for (const gap of ['', '&page=missing']) {
      const hash = '#case?policy=check&trace=DEMO-1042&reply=' + reply + order + gap;
      Object.defineProperty(globalThis, 'window', { configurable: true, value: {location:{hash}} });
      const html = renderToStaticMarkup(createElement(App));
      assert(html.includes(gap ? unknown : known), hash);
      assert(!html.includes(gap ? known : unknown), hash);
      assert(html.includes(order ? '3 lamps · Hold' : '5 lamps · Send'));
      assert(html.includes('1 to send · 3 to hold'));
      assert.doesNotMatch(html, /download=|href="data:|<textarea/);
    }
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'window', descriptor); else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('developer traces expose the selected check, project implementation and matching regression tests', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const visit = (hash: string) => {
    Object.defineProperty(globalThis, 'window', { configurable:true, value:{location:{hash}} });
    return renderToStaticMarkup(createElement(App));
  };
  const repository = 'https://github.com/SafetyMP/commerce-reliability-kit';
  try {
    for (const hash of ['', '#case?reply=confirm&policy=check', '#case?reply=confirm&policy=check&reach=now&listing=3', '#support']) {
      const html = visit(hash);
      assert.doesNotMatch(html, /Developer trace|evaluateDraft|Explore the full toolkit/, hash);
      assert(!html.includes(repository + '/blob/main/'), hash);
    }
    for (const [hash, expected, paths] of [
      ['#case?trace=DEMO-1042', 'PASS · partial_fulfillment', ['apps/demo/src/outbox.ts', 'packages/core/context.ts', 'packages/core/notice.ts', 'packages/core/rules.ts', 'apps/demo/tests/outbox.test.ts', 'tests/fulfillment.test.ts']],
      ['#case?trace=DEMO-1042&page=missing', 'INCONCLUSIVE · incomplete_coverage', ['packages/core/notice.ts']],
      ['#case?trace=DEMO-1050', 'decision = supported · remaining = 0', ['packages/core/rules.ts']],
      ['#case?trace=DEMO-1051', 'decision = open · remaining = 5', ['apps/demo/tests/outbox.test.ts']],
      ['#case?trace=DEMO-1052', 'decision = unknown · remaining = unknown', ['packages/core/context.ts']],
      ['#technical?stage=balance', 'fulfillment.state · FAIL', ['apps/demo/src/evaluator.ts', 'packages/core/line-balance.ts', 'apps/demo/tests/core-parity.test.ts', 'packages/core/index.ts']],
      ['#technical?stage=stock', 'allocation is a simulation', ['apps/demo/src/StockProbe.tsx', 'apps/demo/tests/markup.test.ts', 'tests/inventory.test.ts']],
      ['#replay?revision=conflict', 'INCONCLUSIVE · contradictory_revision', ['apps/demo/src/carton.ts', 'packages/core/rules.ts', 'apps/demo/tests/carton.test.ts']],
    ] as const) {
      assert.match(visit(hash), /Explore the full toolkit/);
      const trace = visit(hash).split('aria-label="Developer trace">')[1]?.split('</section>')[0];
      assert(trace && trace.includes(expected), hash);
      assert(trace.includes('href="' + repository + '" target="_blank" rel="noopener noreferrer"'));
      for (const path of paths) {
        assert(trace.includes('href="' + repository + '/blob/main/' + path + '" target="_blank" rel="noopener noreferrer"'), path);
        assert(readFileSync(new URL('../../../' + path, import.meta.url), 'utf8').length > 0);
      }
    }
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'window', descriptor); else Reflect.deleteProperty(globalThis, 'window');
  }
});
