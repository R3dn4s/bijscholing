/* Herbruikbare quiz-component.
 *
 * Gebruik in een les:
 *   <div class="quiz" data-title="Oefening 1">
 *     <script type="application/json">
 *       [
 *         { "type": "mc", "prompt": "HTML", "options": ["HTML", ...], "answer": 0, "why": "HTML" },
 *         { "type": "input", "prompt": "HTML", "accept": ["propaan-2-ol"], "why": "HTML" },
 *         { "type": "reveal", "prompt": "HTML", "solution": "HTML", "why": "HTML" }
 *       ]
 *     </script>
 *   </div>
 *   <script src="../assets/quiz.js"></script>
 *
 * - Volgorde van vragen en antwoordopties wordt telkens geschud.
 * - Alleen de eerste poging telt voor de score (retrieval: eerst zelf ophalen, dan feedback).
 * - Bij "input" worden hoofdletters, spaties, accenten en soorten streepjes genegeerd.
 * - data-count="20" op .quiz: kies telkens 20 willekeurige vragen uit de pool.
 * - "topic" per vraag + data-links='{"topic": "url"}': score per onderwerp, zwakste eerst.
 */
(function () {
  "use strict";

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* Kies n vragen, evenwichtig verdeeld over de onderwerpen (om beurten één per onderwerp). */
  function pick(questions, n) {
    const groups = {};
    shuffle(questions).forEach((q) => { (groups[q.topic || ""] = groups[q.topic || ""] || []).push(q); });
    const lists = shuffle(Object.values(groups));
    const out = [];
    while (out.length < n && lists.some((l) => l.length)) {
      lists.forEach((l) => { if (l.length && out.length < n) out.push(l.shift()); });
    }
    return shuffle(out);
  }

  function norm(s) {
    return String(s)
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[‐-―−]/g, "-")
      .replace(/\s+/g, "")
      .replace(/\.$/, "");
  }

  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  function build(root, questions) {
    root.querySelectorAll(".q, .score").forEach((n) => n.remove());
    const count = parseInt(root.dataset.count || "0", 10);
    const qs = count > 0 ? pick(questions, count) : shuffle(questions);
    const links = root.dataset.links ? JSON.parse(root.dataset.links) : {};
    const perTopic = {};
    let answered = 0;
    let correct = 0;
    const score = el("div", "score");

    function topicReport() {
      const rows = Object.keys(perTopic)
        .map((t) => ({ t, ...perTopic[t], pct: perTopic[t].ok / perTopic[t].n }))
        .sort((a, b) => a.pct - b.pct);
      if (!rows.length) return "";
      return '<table class="topics"><thead><tr><th>Onderwerp</th><th>Juist</th><th></th></tr></thead><tbody>' +
        rows.map((r) =>
          "<tr><td>" + r.t + "</td><td>" + r.ok + " / " + r.n + "</td><td>" +
          (r.pct < 0.8 ? (links[r.t] ? '<a href="' + links[r.t] + '">herhaal deze les</a>' : "herhalen") : "in orde") +
          "</td></tr>").join("") +
        "</tbody></table>";
    }

    function done(ok, topic) {
      answered++;
      if (ok) correct++;
      if (topic) {
        perTopic[topic] = perTopic[topic] || { ok: 0, n: 0 };
        perTopic[topic].n++;
        if (ok) perTopic[topic].ok++;
      }
      if (answered === qs.length) {
        const pct = Math.round((correct / qs.length) * 100);
        let msg = "Nog even herhalen: lees de uitleg bij de fouten en probeer opnieuw.";
        if (pct >= 90) msg = "Sterk! Dit zit erin. Herhaal het morgen nog eens om het vast te zetten.";
        else if (pct >= 70) msg = "Goed bezig. Kijk de fouten na en doe de oefening straks opnieuw.";
        score.innerHTML =
          "<strong>Score: " + correct + " / " + qs.length + "</strong> (eerste poging). " + msg + " " + topicReport();
        const again = el("button", "again", count > 0 ? "Nieuwe ronde, andere vragen" : "Opnieuw, andere volgorde");
        again.type = "button";
        again.addEventListener("click", () => build(root, questions));
        score.appendChild(again);
        score.classList.add("show");
      }
    }

    qs.forEach((q, i) => {
      const box = el("div", "q");
      box.appendChild(el("div", "q-num", "Vraag " + (i + 1) + " van " + qs.length));
      box.appendChild(el("div", "q-prompt", q.prompt));
      const fb = el("div", "fb");

      function feedback(ok, correctHtml) {
        fb.className = "fb show " + (ok ? "ok" : "no");
        fb.innerHTML =
          '<span class="verdict">' + (ok ? "Juist." : "Niet juist.") + "</span> " +
          (ok ? "" : "Juist antwoord: <strong>" + correctHtml + "</strong>. ") +
          (q.why || "");
        if (window.renderStructures) window.renderStructures(fb);
      }

      if (q.type === "reveal") {
        const show = el("button", "go", "Toon oplossing");
        show.type = "button";
        const sol = el("div", "reveal-sol", q.solution + (q.why ? '<p class="fb-why">' + q.why + "</p>" : ""));
        const self = el("div", "self");
        self.style.display = "none";
        const yes = el("button", "yes", "Ik had het juist");
        const no = el("button", "no", "Ik had een fout");
        [yes, no].forEach((b) => { b.type = "button"; self.appendChild(b); });
        show.addEventListener("click", () => {
          sol.classList.add("show");
          self.style.display = "flex";
          show.disabled = true;
          if (window.renderStructures) window.renderStructures(sol);
        });
        function grade(ok) {
          yes.disabled = no.disabled = true;
          fb.className = "fb show " + (ok ? "ok" : "no");
          fb.innerHTML = '<span class="verdict">' + (ok ? "Goed zo." : "Genoteerd.") + "</span> " +
            (ok ? "" : "Zoek welke stap van het stappenplan misliep en teken hem straks opnieuw.");
          done(ok, q.topic);
        }
        yes.addEventListener("click", () => grade(true));
        no.addEventListener("click", () => grade(false));
        box.appendChild(show);
        box.appendChild(sol);
        box.appendChild(self);
      } else if (q.type === "input") {
        const row = el("div", "input-row");
        const input = el("input");
        input.type = "text";
        input.autocomplete = "off";
        input.spellcheck = false;
        input.placeholder = q.placeholder || "Typ je antwoord";
        const go = el("button", "go", "Controleer");
        go.type = "button";
        let locked = false;
        function check() {
          if (locked || !input.value.trim()) return;
          locked = true;
          const ok = q.accept.map(norm).includes(norm(input.value));
          input.classList.add(ok ? "correct" : "wrong");
          input.readOnly = true;
          go.disabled = true;
          feedback(ok, q.accept[0]);
          done(ok, q.topic);
        }
        go.addEventListener("click", check);
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") check(); });
        row.appendChild(input);
        row.appendChild(go);
        box.appendChild(row);
      } else {
        const opts = el("div", "opts");
        const order = shuffle(q.options.map((html, idx) => ({ html, idx })));
        const buttons = [];
        order.forEach((o) => {
          const b = el("button", "opt", o.html);
          b.type = "button";
          b.addEventListener("click", () => {
            const ok = o.idx === q.answer;
            buttons.forEach((x) => {
              x.disabled = true;
              if (x.dataset.idx === String(q.answer)) x.classList.add("correct");
            });
            if (!ok) b.classList.add("wrong");
            feedback(ok, q.options[q.answer]);
            done(ok, q.topic);
          });
          b.dataset.idx = String(o.idx);
          buttons.push(b);
          opts.appendChild(b);
        });
        box.appendChild(opts);
      }

      box.appendChild(fb);
      root.appendChild(box);
    });
    root.appendChild(score);
    if (window.renderStructures) window.renderStructures(root);
  }

  document.querySelectorAll(".quiz").forEach((root) => {
    const data = root.querySelector('script[type="application/json"]');
    if (!data) return;
    try {
      build(root, JSON.parse(data.textContent));
    } catch (err) {
      root.appendChild(el("p", "", "Quiz kon niet laden: " + err.message));
    }
  });
})();
