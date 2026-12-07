(() => {
  const estado = document.getElementById("EstadoSupabase");
  const panelAutenticacion = document.getElementById("PanelAutenticacion");
  const panelUsuario = document.getElementById("PanelUsuario");
  const listaComentarios = document.getElementById("ListaComentarios");
  const configuracionLista = [
    window.SUPABASE_URL,
    window.SUPABASE_PUBLIC_KEY
  ];

  if (!window.supabase || configuracionLista.some((valor) => (
    typeof valor !== "string" || !valor || valor.startsWith("PEGA_AQUI_")
  ))) {
    estado.textContent = "Falta configurar la URL y la clave pública de Supabase en supabase-config.js.";
    document.querySelectorAll("#ComentariosSupabase input, #ComentariosSupabase textarea, #ComentariosSupabase button")
      .forEach((control) => { control.disabled = true; });
    return;
  }

  const db = window.supabase.createClient(...configuracionLista);
  let usuarioActual = null;

  function mostrarEstado(mensaje) {
    estado.textContent = mensaje;
  }

  function mostrarUsuario(usuario) {
    usuarioActual = usuario;
    panelAutenticacion.hidden = Boolean(usuario);
    panelUsuario.hidden = !usuario;
    document.getElementById("UsuarioActual").textContent = usuario
      ? `Sesión iniciada como ${usuario.user_metadata.nombre || usuario.email}`
      : "";
  }

  async function cargarComentarios() {
    const { data, error } = await db
      .from("comentarios")
      .select("id, nombre, contenido, imagen_url, creado_en")
      .order("creado_en", { ascending: false })
      .limit(50);

    if (error) {
      mostrarEstado(`No se pudieron cargar los comentarios: ${error.message}`);
      return;
    }

    listaComentarios.replaceChildren();
    for (const comentario of data) {
      const elemento = document.createElement("li");
      const autor = document.createElement("strong");
      const texto = document.createElement("p");
      const fecha = document.createElement("small");

      autor.textContent = comentario.nombre;
      elemento.append(autor);

      const contenidoComentario = document.createElement("div");
      contenidoComentario.className = "contenido-comentario";

      if (comentario.contenido) {
        texto.textContent = comentario.contenido;
        contenidoComentario.append(texto);
      }

      if (comentario.imagen_url) {
        const imagen = document.createElement("img");
        imagen.className = "imagen-comentario";
        imagen.src = comentario.imagen_url;
        imagen.alt = "Imagen compartida por " + comentario.nombre;
        imagen.loading = "lazy";
        imagen.referrerPolicy = "no-referrer";
        contenidoComentario.append(imagen);
      }

      if (contenidoComentario.children.length > 0) {
        elemento.append(contenidoComentario);
      }

      fecha.textContent = new Date(comentario.creado_en).toLocaleString();
      elemento.append(fecha);
      listaComentarios.append(elemento);
    }

    if (data.length === 0) {
      const vacio = document.createElement("li");
      vacio.textContent = "Aún no hay comentarios. ¡Sé el primero!";
      listaComentarios.append(vacio);
    }
  }

  document.getElementById("FormularioRegistro").addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);
    const nombre = String(datos.get("nombre")).trim();
    mostrarEstado("Creando cuenta...");

    const { data, error } = await db.auth.signUp({
      email: String(datos.get("email")).trim(),
      password: String(datos.get("password")),
      options: {
        data: { nombre },
        emailRedirectTo: window.location.href
      }
    });

    if (error) {
      mostrarEstado(`No se pudo crear la cuenta: ${error.message}`);
      return;
    }

    formulario.reset();
    mostrarEstado(data.session
      ? "Cuenta creada. Ya puedes publicar comentarios."
      : "Cuenta creada. Revisa tu correo para confirmar la cuenta y luego inicia sesión.");
  });

  document.getElementById("FormularioInicio").addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);
    mostrarEstado("Iniciando sesión...");

    const { error } = await db.auth.signInWithPassword({
      email: String(datos.get("email")).trim(),
      password: String(datos.get("password"))
    });

    if (error) {
      mostrarEstado(`No se pudo iniciar sesión: ${error.message}`);
      return;
    }

    formulario.reset();
    mostrarEstado("Sesión iniciada.");
  });

  document.getElementById("BotonCerrarSesion").addEventListener("click", async () => {
    const { error } = await db.auth.signOut();
    if (error) {
      mostrarEstado(`No se pudo cerrar sesión: ${error.message}`);
      return;
    }
    mostrarEstado("Sesión cerrada.");
  });

  const entradaImagen = document.getElementById("ImagenComentario");
  const vistaPrevia = document.getElementById("VistaPreviaImagen");

  entradaImagen.addEventListener("change", () => {
    const archivo = entradaImagen.files[0];
    vistaPrevia.hidden = true;
    if (vistaPrevia.src.startsWith("blob:")) {
      URL.revokeObjectURL(vistaPrevia.src);
    }
    vistaPrevia.removeAttribute("src");

    if (!archivo) return;
    if (!["image/jpeg", "image/png", "image/gif", "image/webp"].includes(archivo.type)) {
      entradaImagen.value = "";
      mostrarEstado("Selecciona una imagen JPG, PNG, GIF o WebP.");
      return;
    }
    if (archivo.size > 5 * 1024 * 1024) {
      entradaImagen.value = "";
      mostrarEstado("La imagen no puede pesar más de 5 MB.");
      return;
    }

    vistaPrevia.src = URL.createObjectURL(archivo);
    vistaPrevia.hidden = false;
  });

  document.getElementById("FormularioComentario").addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (!usuarioActual) {
      mostrarEstado("Inicia sesión para publicar un comentario.");
      return;
    }

    const formulario = evento.currentTarget;
    const contenido = document.getElementById("TextoComentario").value.trim();
    const archivo = entradaImagen.files[0];
    let imagenUrl = null;

    if (!contenido && !archivo) {
      mostrarEstado("Escribe un comentario o selecciona una imagen.");
      return;
    }

    if (archivo) {
      if (!["image/jpeg", "image/png", "image/gif", "image/webp"].includes(archivo.type)) {
        mostrarEstado("Selecciona una imagen JPG, PNG, GIF o WebP.");
        return;
      }
      if (archivo.size > 5 * 1024 * 1024) {
        mostrarEstado("La imagen no puede pesar más de 5 MB.");
        return;
      }

      const extension = archivo.name.split(".").pop().toLowerCase();
      const ruta = `${usuarioActual.id}/${crypto.randomUUID()}.${extension}`;
      mostrarEstado("Subiendo imagen...");

      const { error: errorSubida } = await db.storage
        .from("comentarios-imagenes")
        .upload(ruta, archivo, {
          cacheControl: "3600",
          upsert: false,
          contentType: archivo.type
        });

      if (errorSubida) {
        mostrarEstado(`No se pudo subir la imagen: ${errorSubida.message}`);
        return;
      }

      const { data: datosPublicos } = db.storage
        .from("comentarios-imagenes")
        .getPublicUrl(ruta);
      imagenUrl = datosPublicos.publicUrl;
    }

    mostrarEstado("Publicando comentario...");
    const { error } = await db.from("comentarios").insert({
      user_id: usuarioActual.id,
      nombre: usuarioActual.user_metadata.nombre || usuarioActual.email,
      contenido,
      imagen_url: imagenUrl
    });

    if (error) {
      mostrarEstado(`No se pudo publicar el comentario: ${error.message}`);
      return;
    }

    formulario.reset();
    vistaPrevia.hidden = true;
    vistaPrevia.removeAttribute("src");
    mostrarEstado("Comentario publicado.");
    await cargarComentarios();
  });

  db.auth.onAuthStateChange((_evento, sesion) => {
    mostrarUsuario(sesion?.user || null);
  });

  db.auth.getSession().then(({ data, error }) => {
    if (error) {
      mostrarEstado(`No se pudo comprobar la sesión: ${error.message}`);
      return;
    }
    mostrarUsuario(data.session?.user || null);
  });

  cargarComentarios();
})();
