/* Herbruikbare component: volledige structuurformules tekenen zoals in het leerboek.
 *
 * Gebruik:
 *   <pre class="sf">
 *   . . H . H . O:lr!
 *   . . | . | . ‖!
 *   H — C — C — C! — H
 *   . . | . |
 *   . . H . H
 *   </pre>
 *   <script src="../assets/structuur.js"></script>
 *
 * Elke regel is een rij van het rooster; cellen worden gescheiden door spaties.
 *   .          lege cel
 *   — of -     enkele binding, horizontaal
 *   |          enkele binding, verticaal
 *   =          dubbele binding, horizontaal
 *   ‖          dubbele binding, verticaal
 *   ≡          drievoudige binding, horizontaal
 *   /  \       schuine enkele binding
 *   C, O, CH3  atoom of groep (cijfers worden subscript)
 *   O:tb       atoom met vrije elektronenparen: t(op), b(eneden), l(inks), r(echts)
 *   C*         sterretje = chiraal koolstofatoom
 *   ...!       uitroepteken achteraan = markeren als functionele groep (rood)
 *
 * Elementen die later in de pagina komen (bv. in een quiz) tekent window.renderStructures(root).
 */
(function () {
  "use strict";

  const BONDS = {
    "—": "b-h", "-": "b-h", "|": "b-v", "=": "b-h2", "‖": "b-v2",
    "≡": "b-h3", "/": "b-up", "\\": "b-down"
  };

  function atomHtml(text) {
    return text
      .replace(/\*/g, '<sup class="chiral">*</sup>')
      .replace(/(\d+)/g, "<sub>$1</sub>");
  }

  function cell(token) {
    const c = document.createElement("span");
    let tok = token;
    let mark = false;
    if (tok.length > 1 && tok.endsWith("!")) { mark = true; tok = tok.slice(0, -1); }
    if (tok === ".") {
      c.className = "sf-c";
    } else if (BONDS[tok]) {
      c.className = "sf-c sf-bond " + BONDS[tok];
    } else {
      const [label, lp] = tok.split(":");
      c.className = "sf-c sf-atom";
      const a = document.createElement("span");
      a.className = "sf-a";
      a.innerHTML = atomHtml(label);
      (lp || "").split("").forEach((side) => {
        if (!"tblr".includes(side)) return;
        const bar = document.createElement("i");
        bar.className = "lp lp-" + side;
        a.appendChild(bar);
      });
      c.appendChild(a);
    }
    if (mark) c.classList.add("sf-mark");
    return c;
  }

  function render(pre) {
    if (pre.dataset.sfDone) return;
    const lines = pre.textContent.split("\n").map((l) => l.trim()).filter((l) => l.length);
    const rows = lines.map((l) => l.split(/\s+/));
    const ncol = Math.max(...rows.map((r) => r.length));
    const grid = document.createElement("div");
    grid.className = "sf-grid";
    grid.style.gridTemplateColumns = "repeat(" + ncol + ", auto)";
    grid.setAttribute("role", "img");
    grid.setAttribute("aria-label", pre.getAttribute("aria-label") || "structuurformule");
    rows.forEach((r) => {
      for (let i = 0; i < ncol; i++) grid.appendChild(cell(r[i] || "."));
    });
    const wrap = document.createElement("div");
    wrap.className = "sf" + (pre.classList.contains("sf-small") ? " sf-small" : "");
    wrap.appendChild(grid);
    wrap.dataset.sfDone = "1";
    pre.replaceWith(wrap);
  }

  window.renderStructures = function (root) {
    (root || document).querySelectorAll("pre.sf").forEach(render);
  };
  window.renderStructures(document);
})();
