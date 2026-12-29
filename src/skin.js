export default `.dsh-sdk-notice,.dsh-sdk-notice *{box-sizing:border-box;font:13px/1.45 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;letter-spacing:normal;text-align:left}
.dsh-sdk-notice{--fg:light-dark(#1b212b,#f3f5fa);--sub:light-dark(#606c7b,#b6bec9);--paper:light-dark(#fff,#212329);--muted:light-dark(#f5f7f9,#30323a);--edge:light-dark(#e5e9ef,#3d4048);--ink:light-dark(#00695f,#78decd);--tint:light-dark(#eaf7f3,#173c37);color:var(--fg)}
.dsh-sdk-notice button{appearance:none;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:5px 9px;border-radius:8px;color:inherit;background:none;border:0;white-space:nowrap;font-weight:500}
.dsh-sdk-notice button:hover{background:var(--muted)}
.dsh-sdk-notice button:focus-visible{outline:2px solid var(--ink)}
.dsh-sdk-notice svg,.dsh-sdk-notice img{flex:none}
.dsh-sdk-notice .entry{padding:4px 8px;border-radius:16px;font-weight:550;color:var(--ink);background:var(--tint);gap:5px}
.dsh-sdk-notice .entry:hover{box-shadow:inset 0 0 0 1px #11867655}
.dsh-sdk-notice .num{font-size:11px;font-weight:650;min-width:16px;text-align:center;background:var(--ink);color:var(--paper);border-radius:10px}
.dsh-sdk-notice.panel{position:fixed;inset:auto;margin:0;padding:0;background:var(--paper);width:min(408px,calc(100vw - 24px));border:1px solid var(--edge);border-radius:17px;box-shadow:0 16px 40px -9px #18263928,0 3px 8px #1534500c;overflow:auto;z-index:99999;overscroll-behavior:contain}
.dsh-sdk-notice.panel:popover-open{display:flex;flex-direction:column}
.dsh-sdk-notice .top,.dsh-sdk-notice .bottom,.dsh-sdk-notice .item,.dsh-sdk-notice .row{display:flex;align-items:center;gap:8px}
.dsh-sdk-notice .top{padding:12px 13px 9px 18px;flex:none}
.dsh-sdk-notice .top strong{font-size:15px;font-weight:640;flex:1}
.dsh-sdk-notice .top button{color:var(--sub);padding:5px}
.dsh-sdk-notice .list{overflow:auto;padding:0 17px;min-height:48px}
.dsh-sdk-notice .item{gap:11px;padding:11px 0;align-items:flex-start}
.dsh-sdk-notice .item+.item{border-top:1px solid var(--edge)}
.dsh-sdk-notice .item img{width:31px;height:31px;border-radius:9px;margin-top:3px}
.dsh-sdk-notice .row{justify-content:space-between;flex-wrap:wrap;gap:3px}
.dsh-sdk-notice .row b{font-weight:610;font-size:13px}
.dsh-sdk-notice .item small{color:var(--sub);display:block;font-size:12px;margin-top:3px}
.dsh-sdk-notice .row i{font-size:11px;color:var(--ink);display:flex;align-items:center;gap:3px;font-weight:520}
.dsh-sdk-notice .bottom{padding:11px 16px;justify-content:space-between;border-top:1px solid var(--edge);margin-top:5px;flex-wrap:wrap;flex:none}
.dsh-sdk-notice .main{background:var(--fg);color:var(--paper);padding:7px 14px;border-radius:9px}
.dsh-sdk-notice .main:hover{background:var(--fg);opacity:.86}
.dsh-sdk-notice .minor{color:var(--sub);padding-inline:5px;font-size:12px}
.dsh-sdk-notice .footnote{font-size:12px;color:var(--sub);margin:0 0 10px}
.dsh-sdk-notice .progress{height:3px;background:var(--edge);border-radius:3px;margin-top:7px}
.dsh-sdk-notice .progress span{display:block;height:100%;background:var(--ink);transition:width .2s}
.dsh-sdk-notice .expanded{color:var(--sub);background:var(--muted);padding:9px 11px;margin-top:7px;border-radius:8px;font-size:12px}
@media(prefers-reduced-motion:no-preference){.dsh-sdk-notice.panel:popover-open{animation:dshSdkShow .18s ease-out}@keyframes dshSdkShow{from{opacity:0;transform:translateY(5px)}}}
@media(max-width:760px){.dsh-sdk-notice .entry .caption{display:none}.dsh-sdk-notice .row b{font-size:12px}}
.dsh-sdk-notice.panel.compact .top{padding:4px 10px 2px 15px}
.dsh-sdk-notice.panel.compact .top strong{font-size:14px}
.dsh-sdk-notice.panel.compact .bottom{margin-top:0;padding:4px 12px}
.dsh-sdk-notice.panel.compact .bottom button{padding:4px 9px;font-size:12px}
.dsh-sdk-notice.panel.compact .item{padding:3px 0;gap:9px}
.dsh-sdk-notice.panel.compact .item img{width:24px;height:24px}
.dsh-sdk-notice.panel.compact .row b,.dsh-sdk-notice.panel.compact .item small{font-size:12px;line-height:15px;margin:0}
.dsh-sdk-notice.panel.compact .row i{line-height:14px}
.dsh-sdk-notice.panel.compact .footnote{font-size:11px;margin:3px 0}

.dsh-sdk-notice .item div{min-width:0;overflow-wrap:anywhere}
.dsh-sdk-notice .row b{flex:1 1 150px}
.dsh-sdk-notice select{font:inherit;background:var(--muted);color:var(--fg);border:none;padding:3px;max-width:104px;border-radius:7px}
.dsh-sdk-notice .bottom button{white-space:normal}
.dsh-sdk-notice .top strong{overflow-wrap:anywhere}
.dsh-sdk-notice .item .row i{max-width:100%}
.dsh-sdk-notice .list{max-height:302px}
.dsh-sdk-notice button:disabled{opacity:.6;cursor:default}
`;
