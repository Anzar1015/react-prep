/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The deployed site's address, such as https://reactprep.example. Optional. */
  readonly VITE_SITE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
