const botonInusual = document.querySelector(".boton-inusual");
const audioInusual = document.querySelector("#audio-inusual");
audioInusual.volume = 0.8;

if (botonInusual && audioInusual) {
  let temporizadorClicInusual;

  function actualizarEstadoInusual(estaActivo) {
    botonInusual.classList.toggle("activo", estaActivo);
    botonInusual.setAttribute("aria-pressed", String(estaActivo));
  }

  function alternarAudioInusual() {
    if (audioInusual.paused) {
      if (audioInusual.ended) audioInusual.currentTime = 0;

      audioInusual.play().then(() => {
        actualizarEstadoInusual(true);
      }).catch(() => {
        actualizarEstadoInusual(false);
      });
    } else {
      audioInusual.pause();
      actualizarEstadoInusual(false);
    }
  }

  botonInusual.addEventListener("click", (evento) => {
    evento.preventDefault();

    if (temporizadorClicInusual) {
      window.clearTimeout(temporizadorClicInusual);
      temporizadorClicInusual = null;
      return;
    }

    temporizadorClicInusual = window.setTimeout(() => {
      temporizadorClicInusual = null;
      alternarAudioInusual();
    }, 280);
  });

  botonInusual.addEventListener("dblclick", (evento) => {
    evento.preventDefault();
    window.clearTimeout(temporizadorClicInusual);
    temporizadorClicInusual = null;

    const enlace = botonInusual.getAttribute("href");
    if (enlace && enlace !== "#") {
      window.location.href = enlace;
    }
  });
}