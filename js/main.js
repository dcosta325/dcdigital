(function () {
  // Number and default message come from src/_data/site.json via the <body> data attributes.
  var WA_NUMBER = (document.body.getAttribute("data-wa-number") || "").replace(/\D/g, "");
  var WA_DEFAULT = document.body.getAttribute("data-wa-default") || "";

  function waLink(text) {
    return "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(text);
  }

  // Every element with data-wa gets a WhatsApp link with its own pre-filled message.
  document.querySelectorAll("[data-wa]").forEach(function (a) {
    a.href = waLink(a.getAttribute("data-wa") || WA_DEFAULT);
    a.target = "_blank";
    a.rel = "noopener";
  });

  // Mobile menu
  var btn = document.querySelector(".menu-btn");
  var links = document.getElementById("nav-links");
  if (btn && links) {
    btn.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // Copy phone number
  document.querySelectorAll(".copy").forEach(function (b) {
    b.addEventListener("click", function () {
      var text = b.getAttribute("data-copy");
      var done = function () { b.textContent = "Copiado"; setTimeout(function () { b.textContent = "Copiar"; }, 1800); };
      var fallback = function () {
        var el = document.getElementById(b.getAttribute("aria-controls"));
        if (!el) return;
        var r = document.createRange(); r.selectNodeContents(el);
        var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        b.textContent = "Selecionado";
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else { fallback(); }
    });
  });

  // Product filters
  var chips = document.querySelectorAll(".chip[data-filter]");
  chips.forEach(function (c) {
    c.addEventListener("click", function () {
      var f = c.getAttribute("data-filter");
      chips.forEach(function (o) { o.setAttribute("aria-pressed", o === c ? "true" : "false"); });
      document.querySelectorAll(".card[data-cat]").forEach(function (card) {
        card.hidden = !(f === "todos" || card.getAttribute("data-cat") === f);
      });
    });
  });

  // Lightbox
  var box = document.getElementById("lightbox");
  if (box) {
    var img = box.querySelector("img");
    var close = function () { box.hidden = true; img.src = ""; };
    document.querySelectorAll(".shot").forEach(function (s) {
      s.addEventListener("click", function () {
        var i = s.querySelector("img");
        img.src = i.src; img.alt = i.alt; box.hidden = false;
        box.querySelector("button").focus();
      });
    });
    box.addEventListener("click", function (e) { if (e.target !== img) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !box.hidden) close(); });
  }

  // FAQ search
  var q = document.getElementById("faq-q");
  if (q) {
    var items = document.querySelectorAll(".faq details");
    var empty = document.getElementById("faq-empty");
    q.addEventListener("input", function () {
      var term = q.value.trim().toLowerCase();
      var shown = 0;
      items.forEach(function (d) {
        var hit = !term || d.textContent.toLowerCase().indexOf(term) !== -1;
        d.hidden = !hit;
        if (hit) shown++;
        if (term && hit) d.open = true;
      });
      empty.hidden = shown !== 0;
    });
  }

  // Vitrine (Produtos): clicking a card grows it from its place into the zoom view, plays its video and shows its spec sheet.
  var zoom = document.getElementById("zoom");
  var dadosEl = document.getElementById("produtos-dados");
  if (zoom && dadosEl) {
    var produtos = JSON.parse(dadosEl.textContent);
    var loja = JSON.parse(document.getElementById("produtos-loja").textContent).nome;
    var botoes = Array.prototype.slice.call(document.querySelectorAll(".peca-btn"));
    var media = document.getElementById("zoom-media");
    var zImg = document.getElementById("zoom-img");
    var zVideo = document.getElementById("zoom-video");
    var zWa = document.getElementById("zoom-wa");
    var semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var atual = -1, origem = null;

    var preencher = function (i) {
      var p = produtos[i];
      atual = i;
      zImg.src = p.foto || p.imagem;
      zImg.alt = "Cartão " + p.nome;
      document.getElementById("zoom-tag").textContent = p.etiqueta || "";
      document.getElementById("zoom-nome").textContent = p.nome;
      document.getElementById("zoom-desc").textContent = p.descricao || "";
      document.getElementById("zoom-preco").textContent = p.preco || "";
      zWa.href = waLink("Olá! Vi o site da " + loja + " e tenho interesse no cartão " + p.nome + ".");
      zVideo.classList.remove("pronto");
      zVideo.removeAttribute("src");
      if (p.video && !semMovimento) {
        zVideo.src = p.video;
        zVideo.poster = p.foto || p.imagem;
        zVideo.oncanplay = function () { zVideo.classList.add("pronto"); zVideo.play().catch(function () {}); };
        zVideo.load();
      }
    };

    // Move the zoom image so it starts exactly over the clicked card, then let it glide to its place.
    var voarDe = function (el, invertido) {
      if (semMovimento || !el) return;
      var a = el.getBoundingClientRect(), b = media.getBoundingClientRect();
      var t = "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px) scale(" + (a.width / b.width) + ")";
      media.style.transition = "none";
      media.style.transform = invertido ? "none" : t;
      media.getBoundingClientRect();
      media.style.transition = "transform .45s cubic-bezier(.2,.7,.2,1)";
      media.style.transform = invertido ? t : "none";
    };

    var abrir = function (i) {
      origem = botoes[i];
      preencher(i);
      zoom.hidden = false;
      document.body.classList.add("zoom-ativo");
      voarDe(origem, false);
      requestAnimationFrame(function () { zoom.classList.add("aberto"); });
      zoom.querySelector(".ficha-fechar").focus({ preventScroll: true });
    };

    var fechar = function () {
      if (zoom.hidden) return;
      zoom.classList.remove("aberto");
      zVideo.pause();
      var alvo = botoes[atual];
      voarDe(alvo, true);
      setTimeout(function () {
        zoom.hidden = true;
        media.style.transform = "";
        document.body.classList.remove("zoom-ativo");
        if (alvo) alvo.focus({ preventScroll: true });
      }, semMovimento ? 0 : 380);
    };

    botoes.forEach(function (b) {
      b.addEventListener("click", function () { abrir(+b.getAttribute("data-index")); });
    });
    zoom.querySelectorAll("[data-fechar]").forEach(function (el) { el.addEventListener("click", fechar); });
    zoom.querySelectorAll("[data-passo]").forEach(function (el) {
      el.addEventListener("click", function () {
        preencher((atual + +el.getAttribute("data-passo") + produtos.length) % produtos.length);
      });
    });
    document.addEventListener("keydown", function (e) {
      if (zoom.hidden) return;
      if (e.key === "Escape") fechar();
      if (e.key === "ArrowRight") preencher((atual + 1) % produtos.length);
      if (e.key === "ArrowLeft") preencher((atual - 1 + produtos.length) % produtos.length);
    });

    // Phone carousel: light up the dot of the card in the middle.
    var grelha = document.getElementById("vitrine-grid");
    var pontos = document.querySelectorAll("#vitrine-dots span");
    var marcar = function () {
      var meio = grelha.scrollLeft + grelha.clientWidth / 2, melhor = 0, dist = Infinity;
      botoes.forEach(function (b, i) {
        var c = b.parentNode.offsetLeft + b.parentNode.offsetWidth / 2;
        if (Math.abs(c - meio) < dist) { dist = Math.abs(c - meio); melhor = i; }
      });
      pontos.forEach(function (p, i) { p.classList.toggle("ativo", i === melhor); });
    };
    if (grelha && pontos.length) { grelha.scrollLeft = 0; grelha.addEventListener("scroll", marcar, { passive: true }); marcar(); }
  }

  // Home page request form: nothing is sent anywhere by the site. The answers are turned into one WhatsApp
  // message and the visitor's own WhatsApp opens with it written, ready to send.
  var form = document.getElementById("pedido-form");
  if (form) {
    var erro = document.getElementById("pedido-erro");
    var caixas = form.querySelectorAll('input[name="servico"]');
    var marcarServico = function (nome) {
      caixas.forEach(function (c) { if (c.value === nome) c.checked = true; });
    };
    var irParaForm = function () {
      document.getElementById("pedido").scrollIntoView({ behavior: "smooth" });
      form.querySelector("#f-nome").focus({ preventScroll: true });
    };

    // "Pedir proposta" on a service card ticks that service and jumps to the form.
    document.querySelectorAll("[data-servico]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        marcarServico(a.getAttribute("data-servico"));
        irParaForm();
      });
    });
    var pedido = new URLSearchParams(location.search).get("servico");
    if (pedido) marcarServico(pedido);

    var valor = function (nome) {
      var el = form.elements[nome];
      return el ? String(el.value || "").trim() : "";
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var nome = valor("nome");
      var servicos = Array.prototype.filter.call(caixas, function (c) { return c.checked; }).map(function (c) { return c.value; });
      var falta = !nome ? "Escreva o seu nome." : !servicos.length ? "Escolha pelo menos um serviço (ou «Ainda não sei»)." : "";
      erro.textContent = falta;
      erro.hidden = !falta;
      if (falta) { (!nome ? form.elements.nome : caixas[0]).focus(); return; }

      var presenca = form.querySelector('input[name="presenca"]:checked');
      var linhas = [
        "Olá! Vim pelo site da " + (form.getAttribute("data-loja") || "") + " e gostava de pedir uma proposta.",
        "",
        "Nome: " + nome
      ];
      var negocio = [valor("negocio"), valor("area")].filter(Boolean).join(" · ");
      if (negocio) linhas.push("Negócio: " + negocio);
      linhas.push("Serviços: " + servicos.join(", "));
      if (presenca) linhas.push("Presença online: " + presenca.value);
      if (valor("objetivo")) linhas.push("Objetivo: " + valor("objetivo"));
      if (valor("prazo")) linhas.push("Prazo: " + valor("prazo"));
      if (valor("mensagem")) linhas.push("", valor("mensagem"));

      var url = waLink(linhas.join("\n"));
      var janela = window.open(url, "_blank");
      if (janela) { janela.opener = null; } else { location.href = url; }
    });
  }

  var calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var temIO = "IntersectionObserver" in window;

  // Home page: grid of sand dots fixed behind the whole page. A slow wave makes it breathe; around the pointer the dots light up and move aside.
  var tela = document.getElementById("hero-pontos");
  if (tela && tela.getContext) {
    var ctx = tela.getContext("2d");
    var hex = (getComputedStyle(document.documentElement).getPropertyValue("--wa").trim() || "#c5b393").replace("#", "");
    if (hex.length === 3) hex = hex.replace(/./g, "$&$&");
    var n = parseInt(hex, 16), rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(",");
    var W = 0, H = 0, PASSO = 30, rato = { x: -1e4, y: -1e4 }, quadro = 0;
    var medir = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = tela.clientWidth; H = tela.clientHeight;
      tela.width = W * dpr; tela.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    var desenhar = function (t) {
      ctx.clearRect(0, 0, W, H);
      for (var y = PASSO / 2; y < H; y += PASSO) {
        for (var x = PASSO / 2; x < W; x += PASSO) {
          var onda = calmo ? 0.5 : (Math.sin(t * 0.0009 + x * 0.012 + y * 0.018) + 1) / 2;
          var dx = x - rato.x, dy = y - rato.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
          var perto = Math.max(0, 1 - d / 160);
          ctx.fillStyle = "rgba(" + rgb + "," + (0.06 + onda * 0.1 + perto * 0.6).toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(x + dx / d * perto * 7, y + dy / d * perto * 7, 1 + perto * 1.6, 0, 6.2832);
          ctx.fill();
        }
      }
    };
    var ciclo = function (t) { desenhar(t); quadro = requestAnimationFrame(ciclo); };
    medir();
    if (calmo) desenhar(0); else quadro = requestAnimationFrame(ciclo);
    window.addEventListener("resize", function () { medir(); if (calmo) desenhar(0); });
    window.addEventListener("pointermove", function (e) {
      rato.x = e.clientX; rato.y = e.clientY;
      if (calmo) desenhar(0);
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", function () { rato.x = rato.y = -1e4; if (calmo) desenhar(0); });
  }

  // Service icons animate on hover (CSS). On touch screens there is no hover, so they play while the card is in the middle of the screen.
  var cartoesServico = document.querySelectorAll(".servico, .servico-mini");
  if (cartoesServico.length && temIO && window.matchMedia("(hover: none)").matches) {
    var ioIcones = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle("anima", e.intersectionRatio > 0.6); });
    }, { threshold: [0, 0.6] });
    cartoesServico.forEach(function (c) { ioIcones.observe(c); });
  }

  // Counters count up from 0 the first time they come into view. The real number is in the HTML, so without JS it still shows.
  var contadores = document.querySelectorAll(".contador[data-alvo]");
  if (contadores.length && temIO && !calmo) {
    var formatar = function (el, v) { el.textContent = (el.getAttribute("data-prefixo") || "") + Math.round(v).toLocaleString("pt-PT") + (el.getAttribute("data-sufixo") || ""); };
    var ioNumeros = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        ioNumeros.unobserve(e.target);
        var el = e.target, alvo = parseFloat(el.getAttribute("data-alvo")) || 0, inicio = null;
        var passo = function (t) {
          if (inicio === null) inicio = t;
          var k = Math.min(1, (t - inicio) / 1600);
          formatar(el, alvo * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(passo);
        };
        requestAnimationFrame(passo);
      });
    }, { threshold: 0.6 });
    contadores.forEach(function (el) { formatar(el, 0); ioNumeros.observe(el); });
  }

  // Cartões NFC: review simulator. Monthly reviews = customers per day × days open per week × 52 / 12 × share who leave a review.
  var sim = document.getElementById("simulador");
  if (sim) {
    var campo = function (id) { return document.getElementById(id); };
    var simLoja = sim.getAttribute("data-loja") || "";
    var calcular = function () {
      var clientes = +campo("sim-clientes").value, dias = +campo("sim-dias").value, pct = +campo("sim-pct").value;
      campo("sim-clientes-v").textContent = clientes;
      campo("sim-dias-v").textContent = dias;
      campo("sim-pct-v").textContent = pct.toLocaleString("pt-PT") + " %";
      var mes = Math.round(clientes * dias * 52 / 12 * pct / 100);
      campo("sim-mes").textContent = mes.toLocaleString("pt-PT");
      campo("sim-ano").textContent = (mes * 12).toLocaleString("pt-PT");
      campo("sim-wa").href = waLink("Olá! Fiz a simulação no site da " + simLoja + " (cerca de " + mes + " reviews por mês) e quero o meu cartão NFC.");
    };
    sim.addEventListener("input", calcular);
    calcular();
  }

  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
})();
