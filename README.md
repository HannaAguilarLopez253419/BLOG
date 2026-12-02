# Mi Blog (GitHub Pages)

Sitio estático en HTML, CSS y JavaScript puro para GitHub Pages.

## Estructura
- `index.html` + `css/blog.css` + `js/blog.js`: portada dinámica que lee `data/cms-content.json`.
- `css/post.css`: hoja de estilos aplicada a cada entrada compilada en `{slug}/index.html`.
- `js/config.js`: textos de cabecera, enlace a la landing y ruta del JSON.
- `data/cms-content.sample.json`: datos de ejemplo para previsualizar el diseño abriendo `index.html?demo=1`.
- `.nojekyll`: evita que GitHub Pages procese las carpetas con Jekyll.
