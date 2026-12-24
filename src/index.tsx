import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/space-grotesk/index.css";
import "@fontsource-variable/manrope/index.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./styles/global.css";
import { App } from "./App";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Unable to find the #root element to mount the AIO MCP website.");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
