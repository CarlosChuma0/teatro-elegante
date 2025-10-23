// =====================
// CARTELERA: FILTRO DE OBRAS
// =====================
(function initCarteleraFilters(){
  const form = document.querySelector('.filters-form');
  const cards = Array.from(document.querySelectorAll('.cards .card'));
  if (!form || cards.length === 0) return;

  const selGenero   = form.elements['genero'];
  const selSala     = form.elements['sala'];
  const selDuracion = form.elements['duracion'];
  const inpSearch   = form.elements['q'];
  const resetBtn    = form.querySelector('button[type="reset"]');
  const countEl     = document.querySelector('.filters-count');
  const emptyEl     = document.getElementById('listingEmpty');

  // --- helpers ---
  const norm = (s) => (s||'')
    .toString()
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'') // saca tildes
    .toLowerCase().trim();

  function parseRange(v){
    if (!v) return null;
    const [min,max] = v.split('-').map(n=>parseInt(n,10));
    return {min: isNaN(min)?0:min, max: isNaN(max)?Infinity:max};
  }

  function getCardText(card){
    const title = card.querySelector('.card__title')?.textContent || '';
    const desc  = card.querySelector('.card__desc')?.textContent || '';
    const meta  = card.querySelector('.card__meta')?.textContent || '';
    return `${title} ${desc} ${meta}`;
  }

  function updateURL(params){
    const usp = new URLSearchParams(location.search);
    // set / delete según corresponda
    for (const [k,v] of Object.entries(params)){
      if (v) usp.set(k, v); else usp.delete(k);
    }
    const newUrl = `${location.pathname}?${usp.toString()}`;
    history.replaceState(null, '', usp.toString() ? newUrl : location.pathname);
  }

  // Restaura estado desde URL (si hay)
  (function restoreFromURL(){
    const usp = new URLSearchParams(location.search);
    if (usp.has('genero'))   selGenero.value   = usp.get('genero');
    if (usp.has('sala'))     selSala.value     = usp.get('sala');
    if (usp.has('duracion')) selDuracion.value = usp.get('duracion');
    if (usp.has('q'))        inpSearch.value   = usp.get('q');
  })();

  // --- core filtering ---
  function applyFilter(){
    const g = selGenero.value;
    const s = selSala.value;
    const d = parseRange(selDuracion.value);
    const q = norm(inpSearch.value);

    let visibleCount = 0;

    cards.forEach(card=>{
      const cg = card.dataset.genre || '';
      const cs = card.dataset.sala || '';
      const cd = parseInt(card.dataset.duration || '0', 10);

      const genreOK   = !g || cg === g;
      const salaOK    = !s || cs === s;
      const durOK     = !d || (cd >= d.min && cd <= d.max);
      const textOK    = !q || norm(getCardText(card)).includes(q);

      const show = genreOK && salaOK && durOK && textOK;

      card.classList.toggle('is-hidden', !show);
      card.setAttribute('aria-hidden', show ? 'false' : 'true');
      if (show) visibleCount++;
    });

    // contador accesible
    if (countEl){
      countEl.textContent = `${visibleCount} ${visibleCount===1 ? 'obra' : 'obras'} encontradas`;
    }
    // estado vacío
    if (emptyEl){
      emptyEl.classList.toggle('is-visible', visibleCount === 0);
    }

    // sincroniza URL
    updateURL({
      genero: selGenero.value || '',
      sala: selSala.value || '',
      duracion: selDuracion.value || '',
      q: inpSearch.value.trim() || ''
    });

    // tracking mínimo (luego lo conectamos a GA)
    trackEvent('cartelera_filter_applied', {
      genero: selGenero.value || 'all',
      sala: selSala.value || 'all',
      duracion: selDuracion.value || 'all',
      q: inpSearch.value ? '[query]' : ''
    });
    document.querySelector('.cards')?.dispatchEvent(new CustomEvent('filterchange'));
  }
 
  // --- listeners ---
  selGenero.addEventListener('change', applyFilter);
  selSala.addEventListener('change', applyFilter);
  selDuracion.addEventListener('change', applyFilter);

  // debounce en búsqueda
  let t;
  inpSearch.addEventListener('input', ()=>{
    clearTimeout(t);
    t = setTimeout(applyFilter, 200);
  });

  // reset
  if (resetBtn){
    resetBtn.addEventListener('click', ()=>{
      // Espera a que el form resetee valores
      setTimeout(()=> {
        applyFilter();
        // opcional: llevar scroll arriba de resultados
        document.querySelector('.listing__inner')?.scrollIntoView({behavior:'smooth', block:'start'});
      }, 0);
    });
  }

  // primera pasada
  applyFilter();
})();
// =====================
// CARTELERA: PAGINACIÓN CLIENT-SIDE
// =====================
(function initClientPagination(){
  const list = document.querySelector('.cards');
  const pag = document.querySelector('.pagination');
  const pagPages = document.querySelector('.pagination__pages');
  if (!list || !pag || !pagPages) return;

  const PAGE_SIZE = 6; // 3x2 en desktop; ajustá a gusto

  // Obtiene todas las cards (no clonadas)
  const allCards = Array.from(list.querySelectorAll('.card'));

  // Lee página desde URL
  function getPageFromURL(){
    const p = parseInt(new URLSearchParams(location.search).get('p') || '1', 10);
    return isNaN(p) || p < 1 ? 1 : p;
  }

  function setPageInURL(p){
    const usp = new URLSearchParams(location.search);
    if (p > 1) usp.set('p', String(p)); else usp.delete('p');
    const newUrl = `${location.pathname}?${usp.toString()}`;
    history.replaceState(null, '', usp.toString() ? newUrl : location.pathname);
  }

  // Devuelve las cards actualmente visibles (filtradas) => las que NO tienen .is-hidden
  function visibleCards(){
    return allCards.filter(c => !c.classList.contains('is-hidden'));
  }

  // Renderiza controles
  function renderControls(current, total){
    pagPages.innerHTML = '';

    // ocultar todo si no hay paginación
    pag.style.display = total <= 1 ? 'none' : '';

    if (total <= 1) return;

    // helper
    const makeLink = (label, page, opts={})=>{
      const a = document.createElement('a');
      a.className = 'pagination__link';
      a.textContent = label;
      if (opts.disabled){
        a.classList.add('is-disabled');
        a.setAttribute('aria-disabled', 'true');
      } else {
        a.href = '#';
        a.addEventListener('click', (e)=>{ e.preventDefault(); goToPage(page); });
      }
      if (opts.current){
        a.classList.add('is-current');
        a.setAttribute('aria-current', 'page');
      }
      return a;
    };

    // Prev
    pagPages.appendChild(makeLink('Anterior', current-1, { disabled: current === 1 }));

    // Números (simple: todos; si querés “…” lo agregamos después)
    for (let i=1; i<=total; i++){
      pagPages.appendChild(makeLink(String(i), i, { current: i===current }));
    }

    // Next
    pagPages.appendChild(makeLink('Siguiente', current+1, { disabled: current === total }));
  }

  // Muestra solo el rango de la página actual
  function applyPage(current){
    const vis = visibleCards();
    const totalPages = Math.max(1, Math.ceil(vis.length / PAGE_SIZE));

    // Corrige si current se sale de rango (por filtros)
    if (current > totalPages) current = totalPages;

    // Oculta todas las visibles y luego muestra el “slice” de esta página
    vis.forEach(c => c.classList.add('is-hidden-by-page'));
    const start = (current - 1) * PAGE_SIZE;
    vis.slice(start, start + PAGE_SIZE).forEach(c => c.classList.remove('is-hidden-by-page'));

    // Render controles, actualizar URL y anunciar
    renderControls(current, totalPages);
    setPageInURL(current);

    // tracking mínimo
    trackEvent('cartelera_paginate', { page: current, total_pages: totalPages });
  }

  // CSS: usamos una clase adicional para no interferir con el filtro
  const style = document.createElement('style');
  style.textContent = `.cards .card.is-hidden-by-page{ display:none !important; }`;
  document.head.appendChild(style);

  // Ir a página
  function goToPage(p){
    applyPage(p);
    // scroll suave arriba de resultados
    document.querySelector('.listing__inner')?.scrollIntoView({ behavior:'smooth', block:'start' });
  }

  // Re-paginar cuando cambien los filtros
list.addEventListener('filterchange', () => applyPage(1));

  // También re-paginá al hacer reset de filtros (por las dudas)
  document.querySelector('.filters-form')?.addEventListener('reset', ()=>{
    setTimeout(()=> applyPage(1), 0);
  });

  // Primera pasada
  applyPage(getPageFromURL());
})();
