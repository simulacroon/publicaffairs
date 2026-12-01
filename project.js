// Publica Affaires — interacciones de las páginas individuales.
// Esc permite regresar a la galería; la navegación y el scroll son nativos.
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') window.location.href = 'index.html#galeria';
});
