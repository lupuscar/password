# Generador de Contraseñas Seguras (Extensión de Chrome)

Extensión ligera para Google Chrome (Manifest V3) que genera contraseñas y frases de paso seguras de forma **100 % local**, sin rastreadores ni conexiones externas.

👉 **[Instalar desde Chrome Web Store](https://chromewebstore.google.com/detail/generador-de-contrase%C3%B1as/dbhhdcmkjobhbahpffhlbbdfapfpmnpd)**

![Generador de Contraseñas Seguras](promo-1280x800.png)

## Características

- **3 modos de generación:**
  - **Estándar:** Longitud de 6 a 64 caracteres, mayúsculas (`A-Z`), minúsculas (`a-z`), números (`0-9`), símbolos y exclusión de caracteres ambiguos (`0, O, l, 1, I`).
  - **Avanzado:** Mínimos configurables por categoría, lista personalizada de símbolos permitidos, exclusión libre de caracteres y prevención de caracteres repetidos seguidos.
  - **Frase de paso (*Passphrase*):** Lista local de 520 palabras memorables, de 3 a 10 palabras, separador configurable, capitalización y número opcional.
- **Generación múltiple:** Genera de **1 a 20 contraseñas** a la vez con vista ampliada a 2 columnas, copia individual y botón para copiar todas.
- **Aleatoriedad criptográfica:** Utiliza `crypto.getRandomValues()` con muestreo por rechazo (sin sesgo de módulo) y mezcla Fisher-Yates.
- **Multiidioma automático:** Se adapta automáticamente al idioma del navegador (**Español**, **Català** o **English**).
- **Tema automático:** Se adapta automáticamente al modo claro u oscuro del navegador (`prefers-color-scheme`).
- **Indicador de fortaleza:** Barra visual y nivel calculado según la entropía.

## Privacidad

- Funciona íntegramente en el navegador del usuario.
- No solicita permisos especiales en `manifest.json`.
- No recopila, almacena en servidores ni transmite ningún dato.

## Instalación manual (Modo desarrollador)

1. Clona o descarga este repositorio:
   ```bash
   git clone https://github.com/lupuscar/password.git
   ```
2. Abre `chrome://extensions` en Google Chrome.
3. Activa el **Modo de desarrollador** (esquina superior derecha).
4. Haz clic en **Cargar descomprimida** y selecciona la carpeta del proyecto.

## Estructura del proyecto

- `manifest.json` — Configuración Manifest V3 de la extensión (`v1.1.0`).
- `popup.html` / `popup.css` / `popup.js` — Interfaz y lógica del generador.
- `i18n.js` — Traducciones (`es`, `ca`, `en`) y detección de idioma del navegador.
- `wordlist.js` — Lista local de palabras para frases de paso.
- `icons/` — Iconos de la extensión (`16`, `48` y `128` px).
- `promo-1280x800.png` — Imagen promocional para la Chrome Web Store.
