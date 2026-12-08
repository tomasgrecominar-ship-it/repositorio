/** Configuración de Tailwind (colores y tipografías de la marca Palser).
 *  Después de cambiar clases en los HTML, regenerar el CSS con:  npm run build:css
 */
module.exports = {
  content: ['./*.html', './parts/*.html', './assets/js/**/*.js'],
  theme: {
    extend: {
      colors: {
        ink: '#0A0A0B',        // fondo principal (negro del logo)
        surface: '#141417',    // tarjetas y secciones alternas
        surface2: '#1C1C21',
        line: '#2A2A31',       // bordes
        fg: '#ECEDEF',         // texto principal
        muted: '#9DA3AB',      // texto secundario
        silver: '#C7CBD1',     // plateado del logo
        red: { DEFAULT: '#E3101B', light: '#FF4A52', dark: '#B00C15' }, // rojo del radar del logo
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Montserrat', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
