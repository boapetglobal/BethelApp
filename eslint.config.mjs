import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const config = [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "coverage/**",
      "next-env.d.ts",
      "public/sw.js",
      "supabase/**",
    ],
  },
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    rules: {
      // Church copy is full of apostrophes ("Today's word"). Escaping them in
      // JSX hurts readability for no accessibility benefit.
      "react/no-unescaped-entities": "off",
    },
  },
];

export default config;
