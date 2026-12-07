# Generador de Contraseñas Seguras (Extensión de Chrome)

Extensión ligera para Google Chrome (Manifest V3) que genera contraseñas aleatorias y seguras de forma **100 % local**, sin rastreadores ni conexiones externas.

👉 **[Instalar desde Chrome Web Store](https://chromewebstore.google.com/detail/generador-de-contrase%C3%B1as/dbhhdcmkjobhbahpffhlbbdfapfpmnpd)**

![Generador de Contraseñas Seguras](promo-1280x800.png)

## Características

- **Aleatoriedad criptográfica:** Utiliza `crypto.getRandomValues()` con muestreo por rechazo (sin sesgo de módulo) y mezcla Fisher-Yates.
- **Longitud personalizable:** Entre **6 y 64 caracteres** (16 por defecto).
- **Conjuntos de caracteres configurables:** Mayúsculas (`A-Z`), minúsculas (`a-z`), números (`0-9`) y símbolos (`!@#$%^&*()-_=+[]{};:,.<>?`), garantizando al menos un carácter de cada categoría seleccionada.
- **Excluir caracteres ambiguos:** Opción para omitir `0, O, l, 1, I`.
- **Indicador de fortaleza:** Barra visual y nivel (*Débil*, *Media*, *Fuerte*, *Muy fuerte*) calculado según la entropía.
- **Copia en un clic:** Copia la contraseña al portapapeles con confirmación visual y guarda tus preferencias localmente en `localStorage`.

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

- `manifest.json` — Configuración Manifest V3 de la extensión.
- `popup.html` / `popup.css` / `popup.js` — Interfaz y lógica del generador.
- `icons/` — Iconos de la extensión (`16`, `48` y `128` px).
- `promo-1280x800.png` — Imagen promocional para la Chrome Web Store.
