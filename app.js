// NortComic: arma el próximo evento y la galería a partir de datos/eventos.json
(function(){
  const DIAS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
  const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const $ = id => document.getElementById(id);
  let datos = null;
  let fotosVisor = [], indiceVisor = 0, tituloVisor = '';

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function fechaDe(ev){
    const [a,m,d] = (ev.fecha || '').split('-').map(Number);
    const [hh,mm] = (ev.hora || '23:59').split(':').map(Number);
    return new Date(a, (m||1)-1, d||1, hh||0, mm||0);
  }
  function hoy0(){ const h = new Date(); return new Date(h.getFullYear(), h.getMonth(), h.getDate()); }
  function esProximo(ev){
    const f = fechaDe(ev);
    return new Date(f.getFullYear(), f.getMonth(), f.getDate()) >= hoy0();
  }
  function fechaLarga(ev){
    if (ev.fecha_texto !== undefined) return ev.fecha_texto;
    const f = fechaDe(ev);
    return `${DIAS[f.getDay()]} ${f.getDate()} de ${MESES[f.getMonth()]} de ${f.getFullYear()}`;
  }
  function textoCuenta(ev){
    const f = fechaDe(ev);
    const dias = Math.round((new Date(f.getFullYear(), f.getMonth(), f.getDate()) - hoy0()) / 864e5);
    if (dias <= 0) return '¡<b>HOY</b>!';
    if (dias === 1) return '¡Es <b>mañana</b>!';
    return `Faltan <b>${dias}</b> días`;
  }
  const linkIg = u => `https://www.instagram.com/${encodeURIComponent(u.replace(/^@/,''))}/`;

  // ---------- próximo evento ----------
  function pintarProximo(lista){
    const caja = $('proximoContenido');
    caja.classList.remove('cargando');
    if (!lista.length){
      caja.innerHTML = `<div class="sin-proximo"><strong>Estamos tramando el próximo…</strong>
        Mientras tanto, seguinos en <a href="${esc(datos.instagram)}" target="_blank" rel="noopener">Instagram</a> para enterarte primero.</div>`;
      return;
    }
    const ev = lista[0];
    const f = fechaDe(ev);
    const filas = [];
    filas.push(`<li><span class="et">Cuándo</span><span>${esc(fechaLarga(ev))}${ev.hora ? ', desde las ' + esc(ev.hora) + ' hs' : ''}</span></li>`);
    if (ev.lugar || ev.ciudad){
      const lugar = [ev.lugar, ev.ciudad].filter(Boolean).map(esc).join(', ');
      filas.push(`<li><span class="et">Dónde</span><span>${ev.mapa ? `<a href="${esc(ev.mapa)}" target="_blank" rel="noopener">${lugar}</a>` : lugar}</span></li>`);
    }
    if (ev.entrada) filas.push(`<li><span class="et">Entrada</span><span>${esc(ev.entrada)}</span></li>`);

    const actividades = (ev.actividades||[]).length
      ? `<div class="fichas">${ev.actividades.map(a => `<span class="ficha">${esc(a)}</span>`).join('')}</div>` : '';
    const stands = (ev.stands||[]).length
      ? `<div><p class="subtitulo">Stands que van a estar</p><div class="stands">${ev.stands.map(s =>
          `<a href="${linkIg(s)}" target="_blank" rel="noopener">@${esc(s.replace(/^@/,''))}</a>`).join('')}</div></div>` : '';
    const botones = [
      ...(ev.enlaces||[]).map(e => `<a class="boton amarillo" href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.texto)}</a>`),
      ev.mapa ? `<a class="boton" href="${esc(ev.mapa)}" target="_blank" rel="noopener">Cómo llegar</a>` : '',
      `<a class="boton blanco" href="${esc(datos.instagram)}" target="_blank" rel="noopener">Ver en Instagram</a>`
    ].join('');

    const globo = ev.globo || `¡Te esperamos el ${f.getDate()} de ${MESES[f.getMonth()]}!`;
    const arte = ev.afiche
      ? `<img class="afiche" src="${esc(ev.afiche)}" alt="Afiche de ${esc(ev.nombre)}">`
      : `<div class="globo">${esc(globo)}</div>
         <img class="personaje" src="${esc(ev.personaje || 'img/personaje.png')}" alt="">`;

    const aviso = ev.reprogramado
      ? `<div class="reprogramado"><strong>Evento reprogramado</strong>${esc(ev.reprogramado)}</div>` : '';

    caja.innerHTML = `
      <article class="evento-grande">
        <div class="evento-info">
          ${aviso}
          <div class="evento-fecha-linea">
            <div class="calendario" aria-hidden="true">
              <div class="dia-sem">${DIAS[f.getDay()].slice(0,3)}</div>
              <div class="num">${f.getDate()}</div>
              <div class="mes">${MESES[f.getMonth()].slice(0,3)}</div>
            </div>
            <div class="cuenta">${textoCuenta(ev)}</div>
          </div>
          <h3>${esc(ev.nombre)}</h3>
          ${ev.bajada ? `<p class="bajada">${esc(ev.bajada)}</p>` : ''}
          <ul class="datos">${filas.join('')}</ul>
          ${ev.descripcion ? `<p class="descripcion">${esc(ev.descripcion)}</p>` : ''}
          ${actividades}
          ${stands}
          <div class="botones">${botones}</div>
        </div>
        <div class="evento-arte">${arte}</div>
      </article>`;

    $('masProximos').innerHTML = lista.slice(1).map(e => `
      <div class="mini-evento">
        <div class="cuando">${esc(fechaLarga(e))}</div>
        <h4>${esc(e.nombre)}</h4>
        <p>${esc([e.lugar, e.ciudad].filter(Boolean).join(', '))}</p>
      </div>`).join('');
  }

  // ---------- galería ----------
  const ONOMATOS = ['¡POW!','¡ZAS!','¡BOOM!','¡WHAM!','¡KAPOW!','¡BAM!'];
  function tapa(ev, i){
    const primera = (ev.fotos||[])[0];
    const src = ev.portada || (primera && (primera.mini || primera.img)) || ev.afiche;
    if (src) return `<img src="${esc(src)}" alt="" loading="lazy">`;
    return `<div class="tapa-vacia"><span class="onomato">${ONOMATOS[i % ONOMATOS.length]}</span><small>Fotos en camino</small></div>`;
  }
  function pintarPasados(lista){
    const caja = $('eventosPasados');
    if (!lista.length){ caja.innerHTML = '<p class="intro">Todavía no hay álbumes.</p>'; return; }
    caja.innerHTML = lista.map((ev, i) => {
      const n = (ev.fotos||[]).length;
      return `<a class="tarjeta" href="#evento/${encodeURIComponent(ev.id)}">
        <div class="tapa">${tapa(ev, i)}</div>
        <div class="pie-tarjeta">
          <h3>${esc(ev.nombre)}</h3>
          <div class="meta"><span>${esc(fechaLarga(ev) || ev.ciudad || '')}</span><span class="n">${n ? n + (n === 1 ? ' foto' : ' fotos') : ''}</span></div>
        </div>
      </a>`;
    }).join('');
  }

  function mostrarAlbum(id){
    const ev = datos.eventos.find(e => e.id === id);
    if (!ev){ location.hash = '#galeria'; return; }
    $('proximo').hidden = true; $('galeria').hidden = true; $('mensajes').hidden = true; $('album').hidden = false;
    $('albumTitulo').textContent = ev.nombre;
    $('albumDatos').textContent = [fechaLarga(ev), ev.lugar, ev.ciudad].filter(Boolean).join(' · ');
    $('albumTexto').textContent = ev.descripcion || '';
    const fotos = ev.fotos || [];
    fotosVisor = fotos; tituloVisor = ev.nombre;
    $('albumFotos').innerHTML = fotos.length
      ? fotos.map((f, i) => `<button type="button" data-i="${i}" aria-label="Ampliar foto ${i+1}">
          <img src="${esc(f.mini || f.img)}" alt="${esc(f.texto || ev.nombre + ', foto ' + (i+1))}" loading="lazy"
               ${f.w && f.h ? `width="${f.w}" height="${f.h}"` : ''}></button>`).join('')
      : `<div class="album-vacio">Todavía no subimos las fotos de este evento.
          Mientras tanto, mirá las historias destacadas en <a href="${esc(datos.instagram)}" target="_blank" rel="noopener">nuestro Instagram</a>.</div>`;
    $('albumFotos').classList.toggle('grilla-fotos', fotos.length > 0);
    window.scrollTo(0, 0);
  }
  function mostrarInicio(){
    $('proximo').hidden = false; $('galeria').hidden = false; $('mensajes').hidden = false; $('album').hidden = true;
  }
  function ruta(){
    const h = decodeURIComponent(location.hash || '');
    if (h.startsWith('#evento/')) mostrarAlbum(h.slice(8));
    else {
      const estabaEnAlbum = !$('album').hidden;
      mostrarInicio();
      if (estabaEnAlbum && h){ const el = document.querySelector(h); if (el) el.scrollIntoView(); }
    }
  }

  // ---------- visor ----------
  function abrirVisor(i){
    indiceVisor = (i + fotosVisor.length) % fotosVisor.length;
    const f = fotosVisor[indiceVisor];
    $('visorImg').src = f.img;
    $('visorImg').alt = f.texto || tituloVisor;
    $('visorPie').textContent = `${tituloVisor} · ${indiceVisor + 1} de ${fotosVisor.length}`;
    $('visor').hidden = false;
    document.body.style.overflow = 'hidden';
    const sig = fotosVisor[(indiceVisor + 1) % fotosVisor.length];
    if (sig) (new Image()).src = sig.img;
  }
  function cerrarVisor(){ $('visor').hidden = true; document.body.style.overflow = ''; $('visorImg').removeAttribute('src'); }

  $('albumFotos').addEventListener('click', e => {
    const b = e.target.closest('button[data-i]'); if (b) abrirVisor(+b.dataset.i);
  });
  $('visorCerrar').onclick = cerrarVisor;
  $('visorAnt').onclick = () => abrirVisor(indiceVisor - 1);
  $('visorSig').onclick = () => abrirVisor(indiceVisor + 1);
  $('visor').addEventListener('click', e => { if (e.target.id === 'visor') cerrarVisor(); });
  document.addEventListener('keydown', e => {
    if ($('visor').hidden) return;
    if (e.key === 'Escape') cerrarVisor();
    if (e.key === 'ArrowLeft') abrirVisor(indiceVisor - 1);
    if (e.key === 'ArrowRight') abrirVisor(indiceVisor + 1);
  });
  let x0 = null;
  $('visor').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, {passive:true});
  $('visor').addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) abrirVisor(indiceVisor + (dx < 0 ? 1 : -1));
  });

  // ---------- mensajes ----------
  const MAIL = 'nortcomic@gmail.com';
  // Los mensajes se mandan por FormSubmit (formsubmit.co) a la casilla de NortComic.
  // Si el servicio falla, se ofrece abrir el correo del visitante con el mensaje armado.
  $('formMensaje').addEventListener('submit', async e => {
    e.preventDefault();
    const nombre = $('msjNombre').value.trim(), texto = $('msjTexto').value.trim();
    const contacto = $('msjContacto').value.trim();
    if (!nombre || !texto) return;
    if ($('msjTrampa').value) return;   // lo completan solo los robots
    const boton = e.target.querySelector('button[type=submit]'), estado = $('msjEstado');
    const asunto = `Mensaje de ${nombre} desde la web`;
    boton.disabled = true; boton.textContent = 'Enviando…';
    estado.className = 'form-nota'; estado.textContent = '';
    try {
      const r = await fetch(`https://formsubmit.co/ajax/${MAIL}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
        body: JSON.stringify({ Nombre: nombre, Contacto: contacto || '(no dejó)', Mensaje: texto,
                               _subject: asunto, _template: 'table', _captcha: 'false',
                               ...(contacto.includes('@') && !contacto.startsWith('@') ? { _replyto: contacto } : {}) })
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || String(d.success) !== 'true') throw new Error(d.message || r.status);
      e.target.reset();
      estado.className = 'form-nota ok';
      estado.textContent = '¡Gracias! Te leímos. Si dejaste cómo contactarte, te respondemos pronto.';
    } catch {
      const cuerpo = `${texto}\n\n— ${nombre}${contacto ? ' (' + contacto + ')' : ''}`;
      estado.className = 'form-nota error';
      estado.innerHTML = `No se pudo enviar. Probá de nuevo o <a href="mailto:${MAIL}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}">mandalo desde tu correo</a>.`;
    } finally {
      boton.disabled = false; boton.textContent = 'Enviar mensaje';
    }
  });
  $('copiarMail').addEventListener('click', async () => {
    const b = $('copiarMail');
    try { await navigator.clipboard.writeText(MAIL); b.textContent = '¡Copiado!'; }
    catch { b.textContent = MAIL; }
    setTimeout(() => { b.textContent = 'Copiar mail'; }, 2000);
  });

  // ---------- fotos sin menú de "guardar imagen" ni arrastre ----------
  document.addEventListener('contextmenu', e => { if (e.target.closest('img, #visor')) e.preventDefault(); });
  document.addEventListener('dragstart', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });

  // ---------- arranque ----------
  fetch('datos/eventos.json', {cache:'no-store'})
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => {
      datos = d;
      if (d.instagram){ $('linkIg').href = d.instagram; $('pieIg').href = d.instagram; }
      const proximos = d.eventos.filter(esProximo).sort((a,b) => fechaDe(a) - fechaDe(b));
      const pasados  = d.eventos.filter(e => !esProximo(e)).sort((a,b) => fechaDe(b) - fechaDe(a));
      pintarProximo(proximos);
      pintarPasados(pasados);
      window.addEventListener('hashchange', ruta);
      ruta();
    })
    .catch(() => {
      $('proximoContenido').classList.remove('cargando');
      $('proximoContenido').textContent = 'No se pudieron cargar los eventos. Probá recargar la página.';
    });
})();
