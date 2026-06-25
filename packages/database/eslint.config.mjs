import config from "@duancanhan/eslint-config/base";

export default [
  ...config,
  {
    // Generated Prisma client and the seed (run via tsx, not part of the build tsconfig).
    ignores: ["src/generated/**", "prisma/**"],
  },
];
