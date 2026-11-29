// Tailwind 4 through PostCSS: works with Turbopack and webpack, and leaves *.module.css as CSS modules.
const config = {
  plugins: { "@tailwindcss/postcss": {} },
};

export default config;
