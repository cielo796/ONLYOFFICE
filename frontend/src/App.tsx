import { useEffect, useMemo, useState } from "react";
import {
  DocumentEditor,
  type IConfig,
} from "@onlyoffice/document-editor-react";

const DOCUMENT_SERVER_URL =
  import.meta.env.VITE_DOCUMENT_SERVER_URL || "http://localhost:8080/";
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3001"
).replace(/\/$/, "");
const ONLYOFFICE_API_BASE_URL = (
  import.meta.env.VITE_ONLYOFFICE_API_BASE_URL ||
  buildOnlyofficeApiBaseUrl(API_BASE_URL)
).replace(/\/$/, "");

type ServiceState = "checking" | "ready" | "error";

type ServiceStatus = {
  state: ServiceState;
  message: string;
};

const checkingStatus = (message: string): ServiceStatus => ({
  state: "checking",
  message,
});

function buildOnlyofficeApiBaseUrl(apiBaseUrl: string) {
  try {
    const url = new URL(apiBaseUrl);

    if (
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname === "::1"
    ) {
      url.hostname = "host.docker.internal";
    }

    return url.toString().replace(/\/$/, "");
  } catch {
    return apiBaseUrl;
  }
}

function buildDocumentServerScriptUrl() {
  return new URL("web-apps/apps/api/documents/api.js", DOCUMENT_SERVER_URL)
    .toString();
}

async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit,
  timeoutMs: number
) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function checkBackend(): Promise<ServiceStatus> {
  try {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/health`,
      {
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      },
      4000
    );

    if (!response.ok) {
      return {
        state: "error",
        message: `Backend returned ${response.status}.`,
      };
    }

    const data = (await response.json()) as { status?: string };

    if (data.status !== "ok") {
      return {
        state: "error",
        message: "Backend health check returned an unexpected payload.",
      };
    }

    return {
      state: "ready",
      message: "Backend is running.",
    };
  } catch (error) {
    return {
      state: "error",
      message:
        error instanceof Error
          ? `Cannot reach backend: ${error.message}`
          : "Cannot reach backend.",
    };
  }
}

async function checkDocumentServer(): Promise<ServiceStatus> {
  try {
    await fetchWithTimeout(
      buildDocumentServerScriptUrl(),
      {
        cache: "no-store",
        mode: "no-cors",
      },
      4000
    );

    return {
      state: "ready",
      message: "Document Server is reachable.",
    };
  } catch (error) {
    return {
      state: "error",
      message:
        error instanceof Error
          ? `Cannot reach Document Server: ${error.message}`
          : "Cannot reach Document Server.",
    };
  }
}

function StatusLine({
  label,
  status,
}: {
  label: string;
  status: ServiceStatus;
}) {
  const color =
    status.state === "ready"
      ? "#0f766e"
      : status.state === "error"
        ? "#b91c1c"
        : "#9a3412";

  return (
    <div
      style={{
        border: `1px solid ${color}20`,
        borderRadius: 12,
        padding: "12px 14px",
        background: `${color}08`,
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 700, color }}>{label}</div>
      <div style={{ marginTop: 4, fontSize: 14, color: "#1f2937" }}>
        {status.message}
      </div>
    </div>
  );
}

export default function App() {
  const [backendStatus, setBackendStatus] = useState<ServiceStatus>(
    checkingStatus("Checking backend status.")
  );
  const [documentServerStatus, setDocumentServerStatus] =
    useState<ServiceStatus>(
      checkingStatus("Checking Document Server status.")
    );
  const [editorError, setEditorError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    setBackendStatus(checkingStatus("Checking backend status."));
    setDocumentServerStatus(
      checkingStatus("Checking Document Server status.")
    );
    setEditorError(null);

    Promise.all([checkBackend(), checkDocumentServer()]).then(
      ([nextBackendStatus, nextDocumentServerStatus]) => {
        if (cancelled) {
          return;
        }

        setBackendStatus(nextBackendStatus);
        setDocumentServerStatus(nextDocumentServerStatus);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [retryToken]);

  const readyForEditor =
    backendStatus.state === "ready" &&
    documentServerStatus.state === "ready" &&
    editorError === null;

  const config = useMemo<IConfig>(
    () => ({
      documentType: "word",
      document: {
        title: "sample.docx",
        fileType: "docx",
        key: "doc-123-v1",
        url: `${ONLYOFFICE_API_BASE_URL}/files/sample.docx`,
      },
      editorConfig: {
        mode: "edit",
        callbackUrl: `${ONLYOFFICE_API_BASE_URL}/onlyoffice/callback`,
        user: {
          id: "user-1",
          name: "Cielo",
        },
      },
      events: {
        onDocumentReady: () => {
          console.log("Document loaded");
        },
        onDocumentStateChange: (event) => {
          const { data } = event as { data?: boolean };
          console.log("Document changed:", data);
        },
        onError: (event) => {
          console.error("ONLYOFFICE error:", event);
          setEditorError("ONLYOFFICE editor failed during initialization.");
        },
      },
    }),
    []
  );

  if (!readyForEditor) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          background:
            "linear-gradient(180deg, #fff7ed 0%, #fffbeb 45%, #ffffff 100%)",
          color: "#111827",
          fontFamily:
            "\"Segoe UI\", \"Hiragino Sans\", \"Yu Gothic UI\", sans-serif",
        }}
      >
        <div
          style={{
            width: "min(720px, 100%)",
            borderRadius: 20,
            padding: 24,
            background: "rgba(255, 255, 255, 0.92)",
            boxShadow: "0 24px 80px rgba(120, 53, 15, 0.14)",
            border: "1px solid rgba(194, 65, 12, 0.12)",
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.2 }}>
            ONLYOFFICE editor is not ready
          </div>
          <p style={{ margin: "12px 0 0", fontSize: 15, lineHeight: 1.7 }}>
            The blank screen happens when a required service is unavailable.
            If Document Server is down, the editor script never loads and the
            old implementation stayed visually blank.
          </p>

          <div
            style={{
              marginTop: 20,
              display: "grid",
              gap: 12,
            }}
          >
            <StatusLine label="Backend" status={backendStatus} />
            <StatusLine
              label="Document Server"
              status={documentServerStatus}
            />
            {editorError ? (
              <StatusLine
                label="Editor"
                status={{ state: "error", message: editorError }}
              />
            ) : null}
          </div>

          <div
            style={{
              marginTop: 20,
              fontSize: 14,
              lineHeight: 1.7,
              color: "#374151",
            }}
          >
            <div>Backend URL: {API_BASE_URL}</div>
            <div>ONLYOFFICE backend URL: {ONLYOFFICE_API_BASE_URL}</div>
            <div>Document Server URL: {DOCUMENT_SERVER_URL}</div>
          </div>

          <div
            style={{
              marginTop: 20,
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <button
              onClick={() => setRetryToken((value) => value + 1)}
              style={{
                border: 0,
                borderRadius: 999,
                padding: "12px 18px",
                background: "#c2410c",
                color: "#fff",
                fontSize: 14,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Retry
            </button>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                fontSize: 13,
                color: "#6b7280",
              }}
            >
              Start Docker Desktop and the Document Server container, then retry.
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ height: "100vh" }}>
      <DocumentEditor
        key={retryToken}
        id="docxEditor"
        documentServerUrl={DOCUMENT_SERVER_URL}
        config={config}
        onLoadComponentError={(_errorCode, errorDescription) => {
          setEditorError(errorDescription);
        }}
      />
    </div>
  );
}
