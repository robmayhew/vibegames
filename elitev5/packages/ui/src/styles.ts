export const STYLES = `
  .vt-hud {
    position: absolute;
    top: 16px;
    left: 16px;
    color: #aaccff;
    font-family: monospace;
    font-size: 13px;
    pointer-events: none;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .vt-stat {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .vt-bar {
    width: 100px;
    height: 8px;
    background: #112244;
    border-radius: 4px;
    overflow: hidden;
  }
  .vt-bar-fill {
    height: 100%;
    background: #44aaff;
    transition: width 0.2s, background 0.3s;
  }
  .vt-alert {
    color: #ffaa44;
    font-size: 14px;
    margin-top: 8px;
    min-height: 18px;
  }
  .vt-galaxy-map {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 10, 0.92);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    z-index: 10;
  }
  .vt-galaxy-map canvas {
    border: 1px solid #223355;
    cursor: crosshair;
  }
  .vt-map-name {
    color: #88ccff;
    font-family: monospace;
    font-size: 14px;
    letter-spacing: 1px;
    min-height: 18px;
  }
  .vt-map-hint {
    color: #556688;
    font-family: monospace;
    font-size: 12px;
  }
  .vt-dock-menu {
    position: absolute;
    inset: 0;
    background: rgba(0, 2, 15, 0.95);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10;
  }
  .vt-dock-inner {
    width: 560px;
    max-height: 90vh;
    overflow-y: auto;
    color: #aaccff;
    font-family: monospace;
    padding: 24px;
    border: 1px solid #223366;
    background: #050815;
  }
  .vt-dock-inner h2 { color: #ffdd88; margin: 0 0 16px; font-size: 20px; }
  .vt-dock-inner h3 { color: #7799cc; margin: 16px 0 8px; font-size: 14px; }
  .vt-dock-section { border-bottom: 1px solid #112244; padding-bottom: 12px; }
  .vt-market { border-collapse: collapse; width: 100%; font-size: 13px; }
  .vt-market th { color: #556688; text-align: left; padding: 2px 8px; }
  .vt-market td { padding: 2px 8px; }
  .vt-dock-inner button {
    margin-top: 8px;
    padding: 6px 14px;
    background: #112244;
    color: #aaccff;
    border: 1px solid #334466;
    cursor: pointer;
    font-family: monospace;
    font-size: 13px;
  }
  .vt-dock-inner button:hover { background: #1a3366; }
  .vt-btn-primary { background: #1a3366 !important; color: #ffdd88 !important; margin-top: 16px !important; }
  .vt-crosshair {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 20px;
    height: 20px;
    pointer-events: none;
  }
  .vt-crosshair::before, .vt-crosshair::after {
    content: '';
    position: absolute;
    background: rgba(100, 180, 255, 0.6);
  }
  .vt-crosshair::before { width: 2px; height: 20px; left: 9px; top: 0; }
  .vt-crosshair::after { width: 20px; height: 2px; top: 9px; left: 0; }
  .vt-mining-indicator {
    position: absolute;
    bottom: 80px;
    left: 50%;
    transform: translateX(-50%);
    color: #44ffaa;
    font-family: monospace;
    font-size: 13px;
    pointer-events: none;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
  }
  .vt-mining-label {
    text-shadow: 0 0 8px #44ffaa;
  }
  .vt-mining-bar-track {
    width: 160px;
    height: 6px;
    background: #0a2a18;
    border: 1px solid #1a5535;
    border-radius: 3px;
    overflow: hidden;
  }
  .vt-mining-bar-fill {
    height: 100%;
    background: #44ffaa;
    border-radius: 3px;
    box-shadow: 0 0 6px #44ffaa;
    transition: width 0.1s linear;
  }
  .vt-menu-screen {
    position: absolute;
    inset: 0;
    background: rgba(0, 2, 15, 0.97);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 20;
  }
  .vt-menu-inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }
  .vt-menu-title {
    color: #ffdd88;
    font-family: monospace;
    font-size: 42px;
    letter-spacing: 8px;
    text-shadow: 0 0 24px rgba(255, 200, 80, 0.5);
    margin-bottom: 4px;
  }
  .vt-menu-subtitle {
    color: #556688;
    font-family: monospace;
    font-size: 14px;
    letter-spacing: 2px;
    margin-bottom: 24px;
  }
  .vt-menu-btn {
    width: 240px;
    padding: 10px 20px;
    background: #112244;
    color: #aaccff;
    border: 1px solid #334466;
    cursor: pointer;
    font-family: monospace;
    font-size: 15px;
    letter-spacing: 2px;
  }
  .vt-menu-btn:hover { background: #1a3366; }
  .vt-menu-btn-primary {
    background: #1a3366;
    color: #ffdd88;
    border-color: #445588;
  }
  .vt-menu-btn-primary:hover { background: #243d77; }
  .vt-controls-overlay {
    position: absolute;
    inset: 0;
    background: rgba(0, 2, 15, 0.95);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 30;
  }
  .vt-controls-inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    padding: 32px;
    border: 1px solid #223366;
    background: #050815;
  }
  .vt-controls-title {
    color: #ffdd88;
    font-family: monospace;
    font-size: 22px;
    letter-spacing: 6px;
  }
  .vt-ctrl-table {
    border-collapse: collapse;
    font-family: monospace;
    font-size: 14px;
    color: #aaccff;
  }
  .vt-ctrl-table td { padding: 4px 16px; }
  .vt-ctrl-key {
    color: #ffdd88;
    text-align: right;
    min-width: 120px;
  }
  .vt-controls-hint {
    color: #556688;
    font-family: monospace;
    font-size: 12px;
  }
`;

export function injectStyles(): void {
  if (document.getElementById('vt-styles')) return;
  const style = document.createElement('style');
  style.id = 'vt-styles';
  style.textContent = STYLES;
  document.head.appendChild(style);
}
