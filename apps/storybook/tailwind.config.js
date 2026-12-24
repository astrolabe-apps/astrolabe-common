/** @type {import('tailwindcss').Config} */

module.exports = {
  content: [
    "./src/stories/**/*.{js,ts,jsx,tsx,mdx}",
    "../../npm/ui/ui/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  presets: [require("./tailwind.config.ts")],
  // Generate all css for changing styles on Storybook
  safelist: [
    {
      pattern: /.*/,
    },
  ],
};
