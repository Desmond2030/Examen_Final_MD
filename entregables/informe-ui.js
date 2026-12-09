(function () {
  "use strict";

  function slugify(text) {
    return (
      text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "seccion"
    );
  }

  function cleanHeadingText(heading) {
    var clone = heading.cloneNode(true);
    var anchors = clone.querySelectorAll(".anchor-link");
    anchors.forEach(function (a) {
      a.remove();
    });
    return clone.textContent.replace(/\s+/g, " ").trim();
  }

  function buildShell(mainEl) {
    var topbar = document.createElement("header");
    topbar.className = "report-topbar";
    topbar.innerHTML =
      '<div class="topbar-brand">' +
      '  <button type="button" class="topbar-btn btn-toc-toggle" aria-label="Abrir índice" aria-expanded="false">☰ Índice</button>' +
      '  <span class="topbar-logo" aria-hidden="true">CCSS</span>' +
      '  <div class="topbar-titles">' +
      '    <span class="topbar-title">Informe Técnico · Salarios CCSS</span>' +
      '    <span class="topbar-subtitle">CRISP-DM · Minería de Datos 1 · Grupo #3</span>' +
      "  </div>" +
      "</div>" +
      '<div class="topbar-actions">' +
      '  <button type="button" id="btn-toggle-code" class="topbar-btn" aria-pressed="false">Ocultar código</button>' +
      '  <a class="topbar-link" href="Informe_Tecnico_CRISP-DM.docx" download title="Descargar informe en Word">Word</a>' +
      '  <a class="topbar-link" href="Presentacion_Final_CCSS.pptx" download title="Descargar presentación final">Presentación</a>' +
      "</div>" +
      '<div class="reading-progress" aria-hidden="true"></div>';

    var layout = document.createElement("div");
    layout.className = "report-layout";

    var sidebar = document.createElement("aside");
    sidebar.className = "report-sidebar";
    sidebar.setAttribute("aria-label", "Índice del informe");
    sidebar.innerHTML =
      '<div class="report-sidebar-header">Contenido</div>' +
      '<nav class="report-toc"></nav>';

    var contentWrap = document.createElement("div");
    contentWrap.className = "report-content-wrap";

    var backdrop = document.createElement("div");
    backdrop.className = "sidebar-backdrop";

    var parent = mainEl.parentNode;
    parent.insertBefore(topbar, mainEl);
    parent.insertBefore(backdrop, mainEl);
    parent.insertBefore(layout, mainEl);

    contentWrap.appendChild(mainEl);
    layout.appendChild(sidebar);
    layout.appendChild(contentWrap);

    var backTopBtn = document.createElement("button");
    backTopBtn.type = "button";
    backTopBtn.className = "btn-back-top";
    backTopBtn.setAttribute("aria-label", "Volver arriba");
    backTopBtn.textContent = "↑ Arriba";
    document.body.appendChild(backTopBtn);

    return {
      topbar: topbar,
      progressBar: topbar.querySelector(".reading-progress"),
      tocToggleBtn: topbar.querySelector(".btn-toc-toggle"),
      codeToggleBtn: topbar.querySelector("#btn-toggle-code"),
      sidebar: sidebar,
      tocNav: sidebar.querySelector(".report-toc"),
      backdrop: backdrop,
      backTopBtn: backTopBtn,
    };
  }

  function enhanceCells(mainEl) {
    var firstMarkdown = mainEl.querySelector(".jp-MarkdownCell");
    if (firstMarkdown) {
      firstMarkdown.classList.add("report-cover-cell");
    }

    var codeCells = mainEl.querySelectorAll(".jp-CodeCell");
    codeCells.forEach(function (cell) {
      var children = cell.querySelectorAll(".jp-OutputArea-child");
      var hasVisibleOutput = false;
      children.forEach(function (child) {
        if (
          child.querySelector("img, svg, table, canvas, iframe") ||
          child.textContent.trim().length > 0
        ) {
          hasVisibleOutput = true;
        }
      });
      if (!hasVisibleOutput) {
        cell.classList.add("is-empty-output");
      }
    });

    var h1s = mainEl.querySelectorAll("h1");
    h1s.forEach(function (h1) {
      var txt = cleanHeadingText(h1);
      if (/^Parte\s+/i.test(txt)) {
        var mdCell = h1.closest(".jp-MarkdownCell");
        if (mdCell) {
          mdCell.classList.add("part-divider-cell");
        }
      } else if (/^FASE\s+/i.test(txt)) {
        h1.classList.add("phase-heading");
      }
    });

    var paragraphs = mainEl.querySelectorAll(".jp-RenderedMarkdown p");
    paragraphs.forEach(function (p) {
      var txt = p.textContent.trim();
      if (/^(Interpretaci[oó]n|Conclusi[oó]n)\b/i.test(txt)) {
        p.classList.add("callout-interpretacion");
      }
    });

    var mdTables = mainEl.querySelectorAll(".jp-RenderedMarkdown table");
    mdTables.forEach(function (table) {
      if (
        table.parentElement &&
        table.parentElement.classList.contains("table-scroll-wrap")
      ) {
        return;
      }
      var wrapper = document.createElement("div");
      wrapper.className = "table-scroll-wrap";
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    });
  }

  function buildToc(mainEl, tocNav, closeDrawer) {
    var headings = Array.prototype.slice.call(
      mainEl.querySelectorAll("h1, h2, h3")
    );
    var seenIds = new Map();
    var tocItems = [];

    headings.forEach(function (heading) {
      var text = cleanHeadingText(heading);
      if (!text) return;

      var baseId = heading.getAttribute("id") || slugify(text);
      var count = seenIds.get(baseId) || 0;
      seenIds.set(baseId, count + 1);
      var uniqueId = count === 0 ? baseId : baseId + "-" + (count + 1);
      heading.id = uniqueId;

      var anchor = heading.querySelector("a.anchor-link");
      if (anchor) {
        anchor.setAttribute("href", "#" + uniqueId);
      }

      var tag = heading.tagName.toUpperCase();
      var includeInToc =
        tag === "H1" ||
        tag === "H2" ||
        (tag === "H3" && /^\d+\.\d+\b/.test(text));

      if (!includeInToc) return;

      var link = document.createElement("a");
      link.className = "toc-link toc-level-" + tag.slice(1);
      link.href = "#" + uniqueId;
      link.textContent = text;
      link.addEventListener("click", function () {
        closeDrawer();
      });

      tocNav.appendChild(link);
      tocItems.push({ heading: heading, link: link });
    });

    if (tocItems.length === 0) return;

    var activeLink = null;
    function setActive(link) {
      if (activeLink === link) return;
      if (activeLink) activeLink.classList.remove("is-active");
      activeLink = link;
      if (activeLink) {
        activeLink.classList.add("is-active");
        activeLink.scrollIntoView({ block: "nearest" });
      }
    }

    function updateActiveByScroll() {
      var offset = 110;
      var current = tocItems[0];
      for (var i = 0; i < tocItems.length; i++) {
        var top = tocItems[i].heading.getBoundingClientRect().top;
        if (top <= offset) {
          current = tocItems[i];
        } else {
          break;
        }
      }
      if (current) setActive(current.link);
    }

    if ("IntersectionObserver" in window) {
      var visibleSet = new Set();
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              visibleSet.add(entry.target);
            } else {
              visibleSet.delete(entry.target);
            }
          });
          if (visibleSet.size > 0) {
            for (var i = 0; i < tocItems.length; i++) {
              if (visibleSet.has(tocItems[i].heading)) {
                setActive(tocItems[i].link);
                return;
              }
            }
          }
          updateActiveByScroll();
        },
        { rootMargin: "-72px 0px -70% 0px", threshold: 0 }
      );
      tocItems.forEach(function (item) {
        observer.observe(item.heading);
      });
    } else {
      window.addEventListener("scroll", updateActiveByScroll, { passive: true });
    }

    updateActiveByScroll();
  }

  function setupLightbox(mainEl) {
    var lightbox = document.createElement("div");
    lightbox.className = "img-lightbox";
    lightbox.setAttribute("role", "dialog");
    lightbox.setAttribute("aria-modal", "true");
    lightbox.setAttribute("aria-label", "Vista ampliada de gráfico");

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "img-lightbox-close";
    closeBtn.setAttribute("aria-label", "Cerrar imagen");
    closeBtn.innerHTML = "&times;";

    var imgEl = document.createElement("img");
    imgEl.alt = "";

    lightbox.appendChild(closeBtn);
    lightbox.appendChild(imgEl);
    document.body.appendChild(lightbox);

    function open(src, alt) {
      imgEl.src = src;
      imgEl.alt = alt || "Gráfico ampliado";
      lightbox.classList.add("is-open");
    }

    function close() {
      lightbox.classList.remove("is-open");
      imgEl.removeAttribute("src");
    }

    var images = mainEl.querySelectorAll(".jp-RenderedImage img");
    images.forEach(function (img) {
      img.title = "Haz clic para ampliar";
      img.addEventListener("click", function () {
        open(img.src, img.alt);
      });
    });

    closeBtn.addEventListener("click", close);
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) {
        close();
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && lightbox.classList.contains("is-open")) {
        close();
      }
    });
  }

  function init() {
    var mainEl = document.querySelector("main");
    if (!mainEl) return;

    var ui = buildShell(mainEl);

    function openDrawer() {
      ui.sidebar.classList.add("is-open");
      ui.backdrop.classList.add("is-open");
      ui.tocToggleBtn.setAttribute("aria-expanded", "true");
    }

    function closeDrawer() {
      ui.sidebar.classList.remove("is-open");
      ui.backdrop.classList.remove("is-open");
      ui.tocToggleBtn.setAttribute("aria-expanded", "false");
    }

    ui.tocToggleBtn.addEventListener("click", function () {
      if (ui.sidebar.classList.contains("is-open")) {
        closeDrawer();
      } else {
        openDrawer();
      }
    });

    ui.backdrop.addEventListener("click", closeDrawer);

    ui.codeToggleBtn.addEventListener("click", function () {
      var hidden = document.body.classList.toggle("code-hidden");
      ui.codeToggleBtn.setAttribute("aria-pressed", hidden ? "true" : "false");
      ui.codeToggleBtn.textContent = hidden
        ? "Mostrar código"
        : "Ocultar código";
    });

    ui.backTopBtn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    function onScroll() {
      var scrollTop = window.scrollY || document.documentElement.scrollTop;
      var docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      var pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      ui.progressBar.style.width = pct.toFixed(2) + "%";

      if (scrollTop > 400) {
        ui.backTopBtn.classList.add("is-visible");
      } else {
        ui.backTopBtn.classList.remove("is-visible");
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    enhanceCells(mainEl);
    buildToc(mainEl, ui.tocNav, closeDrawer);
    setupLightbox(mainEl);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
