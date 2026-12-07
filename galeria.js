const galerias = document.querySelectorAll(".galeria-escuela");

if (galerias.length > 0) {
  galerias.forEach((galeria) => {
    galeria.setAttribute("role", "group");
    galeria.setAttribute("aria-label", "Galería de fotos");
  });

  const fotosGaleria = Array.from(document.querySelectorAll(".galeria-escuela .foto-escuela"));
  const visorGaleria = document.createElement("dialog");
  visorGaleria.className = "visor-galeria";
  visorGaleria.setAttribute("aria-label", "Visor de fotos de la escuela");
  visorGaleria.innerHTML = `
    <button class="visor-cerrar" type="button" aria-label="Cerrar galería">&times;</button>
    <button class="visor-anterior" type="button" aria-label="Foto anterior">&larr;</button>
    <img class="visor-foto" alt="">
    <button class="visor-siguiente" type="button" aria-label="Foto siguiente">&rarr;</button>
  `;
  document.body.append(visorGaleria);

  const fotoAmpliada = visorGaleria.querySelector(".visor-foto");
  let indiceFoto = 0;
  let fotoOrigen = null;

  function ajustarFotoVisor() {
    if (!fotoAmpliada.naturalWidth || !fotoAmpliada.naturalHeight) return;

    const espacioLateral = window.innerWidth <= 700 ? 128 : 160;
    const anchoMaximo = Math.max(1, window.innerWidth - espacioLateral);
    const altoMaximo = window.innerHeight * 0.9;
    const escala = Math.min(
      anchoMaximo / fotoAmpliada.naturalWidth,
      altoMaximo / fotoAmpliada.naturalHeight
    );

    fotoAmpliada.style.width = `${fotoAmpliada.naturalWidth * escala}px`;
    fotoAmpliada.style.height = `${fotoAmpliada.naturalHeight * escala}px`;
  }

  function mostrarFoto(indice) {
    indiceFoto = (indice + fotosGaleria.length) % fotosGaleria.length;
    const miniatura = fotosGaleria[indiceFoto].querySelector("img");
    if (!miniatura) return;

    fotoAmpliada.alt = miniatura.alt;
    fotoAmpliada.onload = ajustarFotoVisor;
    fotoAmpliada.src = miniatura.src;
    if (fotoAmpliada.complete) ajustarFotoVisor();
    if (!visorGaleria.open) visorGaleria.showModal();
  }

  fotosGaleria.forEach((foto, indice) => {
    foto.addEventListener("click", (evento) => {
      evento.preventDefault();
      fotoOrigen = foto;
      mostrarFoto(indice);
    });
  });

  visorGaleria.querySelector(".visor-cerrar").addEventListener("click", () => visorGaleria.close());
  visorGaleria.querySelector(".visor-anterior").addEventListener("click", () => mostrarFoto(indiceFoto - 1));
  visorGaleria.querySelector(".visor-siguiente").addEventListener("click", () => mostrarFoto(indiceFoto + 1));

  visorGaleria.addEventListener("keydown", (evento) => {
    if (evento.key === "ArrowLeft") mostrarFoto(indiceFoto - 1);
    if (evento.key === "ArrowRight") mostrarFoto(indiceFoto + 1);
  });

  visorGaleria.addEventListener("close", () => {
    const fotoAlCerrar = fotoOrigen;
    if (fotoAlCerrar?.matches(":hover")) {
      fotoAlCerrar.classList.add("sin-hover");
      fotoAlCerrar.addEventListener("pointerleave", () => {
        fotoAlCerrar.classList.remove("sin-hover");
      }, { once: true });
    }

    fotoOrigen?.blur();
    fotoOrigen = null;
  });

  window.addEventListener("resize", ajustarFotoVisor);
}