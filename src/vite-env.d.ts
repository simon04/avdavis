/// <reference types="vite-plus/client" />

// fallback for type-aware linting, which does not run the Vue content mapper
declare module "*.vue" {
  import type { DefineComponent } from "vue";
  const component: DefineComponent;
  export default component;
}
