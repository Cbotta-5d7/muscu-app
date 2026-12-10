// Rendu minimal du format .dc.html de la maquette (support.js absent du zip), pour les captures de comparaison.
(function () {
  class DCLogic { constructor(props) { this.props = props } }
  window.DCLogic = DCLogic
  const evalIn = (expr, scope) => { try { return Function('scope', `with (scope) { return (${expr}) }`)(scope) } catch (e) { return undefined } }
  const interp = (str, scope, attr) => {
    const m = attr && str.match(/^\s*\{\{([\s\S]+?)\}\}\s*$/)
    if (m) return evalIn(m[1], scope)
    return str.replace(/\{\{([\s\S]+?)\}\}/g, (_, e) => { const v = evalIn(e, scope); return v == null ? '' : String(v) })
  }
  function load(name) {
    const x = new XMLHttpRequest(); x.open('GET', name + '.dc.html', false); x.send()
    const doc = new DOMParser().parseFromString(x.responseText, 'text/html')
    return parse(doc)
  }
  function parse(doc) {
    const root = doc.querySelector('x-dc')
    const sc = doc.querySelector('script[type="text/x-dc"]')
    const defaults = {}
    try { const p = JSON.parse(sc.dataset.props || '{}'); for (const k in p) if (p[k] && 'default' in p[k]) defaults[k] = p[k].default } catch (e) {}
    const Comp = Function('DCLogic', sc.textContent + '; return Component')(DCLogic)
    return { root, Comp, defaults }
  }
  function renderComp(c, props) {
    const inst = new c.Comp({ ...c.defaults, ...props })
    const vals = inst.renderVals() || {}
    const frag = document.createDocumentFragment()
    for (const n of [...c.root.childNodes]) {
      if (n.nodeName === 'HELMET') { for (const h of [...n.childNodes]) document.head.appendChild(h.cloneNode(true)); continue }
      renderNode(n, vals, frag)
    }
    return frag
  }
  function renderNode(n, scope, out) {
    if (n.nodeType === 3) { out.appendChild(document.createTextNode(interp(n.textContent, scope))); return }
    if (n.nodeType !== 1) return
    const tag = n.nodeName
    if (tag === 'SC-FOR') {
      const list = interp(n.getAttribute('list'), scope, true) || []
      const as = n.getAttribute('as')
      for (const item of list) for (const c of [...n.childNodes]) renderNode(c, { ...scope, [as]: item }, out)
      return
    }
    if (tag === 'SC-IF') {
      if (interp(n.getAttribute('value'), scope, true)) for (const c of [...n.childNodes]) renderNode(c, scope, out)
      return
    }
    if (tag === 'DC-IMPORT') {
      const props = {}
      for (const a of n.attributes) if (!['name', 'hint-size'].includes(a.name)) props[a.name] = interp(a.value, scope, true)
      out.appendChild(renderComp(load(n.getAttribute('name')), props))
      return
    }
    const el = document.createElementNS(n.namespaceURI, n.localName)
    for (const a of n.attributes) {
      if (a.name.startsWith('hint-')) continue
      const v = interp(a.value, scope, true)
      el.setAttribute(a.name, v === true ? '' : v)
    }
    for (const c of [...n.childNodes]) renderNode(c, scope, el)
    out.appendChild(el)
  }
  document.addEventListener('DOMContentLoaded', () => {
    const c = parse(document)
    const frag = renderComp(c, {})
    c.root.replaceWith(frag)
    document.querySelectorAll('script[type="text/x-dc"]').forEach(s => s.remove())
    document.documentElement.dataset.rendered = '1'
  })
})()
