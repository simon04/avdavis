import type { DefineComponent } from "vue";

declare module "vue" {
  interface GlobalComponents {
    /** custom element registered by @albina-euregio/linea */
    "linea-plot": DefineComponent<{
      showtitle?: boolean;
      showsurfacehoarseries?: boolean;
      showexport?: boolean;
      showdatepicker?: boolean;
      features?: string;
      forecast?: string;
    }>;
  }
}
