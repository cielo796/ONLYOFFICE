/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DOCUMENT_SERVER_URL: string;
  readonly VITE_API_BASE_URL: string;
  readonly VITE_ONLYOFFICE_API_BASE_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
