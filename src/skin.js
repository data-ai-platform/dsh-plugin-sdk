export default `
.dsh-sdk-notice {
 --fg:light-dark(#18222d,#f0f5fa);--sub:light-dark(#566474,#bdc8d3);--paper:light-dark(white,#20242b);--edge:light-dark(#e4e9ed,#3c434d);--ink:light-dark(#006c60,#71e1c7);--tint:light-dark(#eaf7f3,#193d38);--hover:light-dark(#f1f4f5,#303842);color:var(--fg);
}
.dsh-sdk-notice,.dsh-sdk-notice *{box-sizing:border-box;font:13px/1.46 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;letter-spacing:normal;text-align:left}
.dsh-sdk-notice button{cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:6px 9px;border-radius:8px;color:inherit;background:transparent;border:0;font-weight:500;text-align:center}
.dsh-sdk-notice button:hover{background:var(--hover)}
.dsh-sdk-notice button:focus-visible{outline:2px solid var(--ink)}
.dsh-sdk-notice svg,.dsh-sdk-notice img{flex:none}
.dsh-sdk-notice .entry{padding:4px 8px;white-space:nowrap;border-radius:20px;font-weight:550;color:var(--ink);background:var(--tint)}
.dsh-sdk-notice .entry:hover,.dsh-sdk-notice .entry[aria-expanded=true]{box-shadow:inset 0 0 0 1px #11867633;background:var(--tint)}
.dsh-sdk-notice .num{font-size:11px;font-weight:650;min-width:16px;text-align:center;background:var(--ink);color:var(--paper);border-radius:12px}
.dsh-sdk-notice.panel{position:fixed;inset:auto;margin:0;padding:0;background:var(--paper);border:1px solid var(--edge);border-radius:15px;box-shadow:0 9px 32px #142b4214,0 2px 6px #142b420d;overflow:auto;overscroll-behavior:contain;z-index:99999}
.dsh-sdk-notice.panel:popover-open{display:flex;flex-direction:column}
.dsh-sdk-notice :is(.top,.bottom){display:flex;align-items:center;gap:8px;flex:none}
.dsh-sdk-notice .top{padding:9px 10px 4px 17px}
.dsh-sdk-notice .top strong{font-weight:630;font-size:14px}
.dsh-sdk-notice .total{font-size:11px;line-height:18px;min-width:18px;text-align:center;border-radius:6px;background:var(--hover);color:var(--sub)}
.dsh-sdk-notice button.close{margin-left:auto;padding:6px;color:var(--sub)}
.dsh-sdk-notice .list{overflow:auto;min-height:40px;padding:0 8px 6px}
.dsh-sdk-notice .identity{display:grid;width:100%;align-items:center;justify-content:initial;text-align:left;grid-template-columns:24px minmax(0,1fr) auto auto 12px;gap:9px;padding:9px 8px}
.dsh-sdk-notice .identity img{width:24px;height:24px;border-radius:7px}
.dsh-sdk-notice .identity b{font-size:13px;font-weight:550;overflow-wrap:anywhere;line-height:1.35}
.dsh-sdk-notice .identity>svg{color:var(--sub);width:12px}
.dsh-sdk-notice .ver{color:var(--sub);font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap}
.dsh-sdk-notice .badge{display:inline-flex;color:var(--ink);gap:3px;align-items:center;font-size:12px;font-weight:520;max-width:90px;overflow-wrap:anywhere}
.dsh-sdk-notice .badge:is([data-phase=failed],[data-phase=unknown]){color:light-dark(#a54e09,#ffc681)}
.dsh-sdk-notice[data-single=false] .identity[aria-expanded=true]{background:var(--hover)}
.dsh-sdk-notice progress{display:block;margin:0 auto 6px;width:94%;accent-color:var(--ink);height:5px}
.dsh-sdk-notice :is(.detail,.shared,.notice-status){color:var(--sub);font-size:12px;line-height:1.55;overflow-wrap:anywhere}
.dsh-sdk-notice .detail{margin:5px 9px 8px 41px}
.dsh-sdk-notice :is(.shared,.notice-status){margin:4px 8px;padding:9px 12px;background:var(--hover);border-radius:9px}
.dsh-sdk-notice .shared strong{margin-right:8px;font-weight:600;font-size:12px;color:var(--fg)}
.dsh-sdk-notice .shared small{display:block;margin-block:3px;font-size:11px}
.dsh-sdk-notice .notice-status{margin:1px 15px 8px;color:var(--ink);background:var(--tint);flex:none}
.dsh-sdk-notice .go{font-size:12px;color:var(--ink);padding:3px 0;margin-right:12px}
.dsh-sdk-notice .go:hover{background:none;text-decoration:underline}
.dsh-sdk-notice .bottom{border-top:1px solid var(--edge);justify-content:space-between;padding:8px 12px 9px 9px}
.dsh-sdk-notice .minor{color:var(--sub);font-size:12px}
.dsh-sdk-notice .main{color:var(--ink);background:var(--tint);font-weight:570;padding:6px 13px;font-size:12px}
.dsh-sdk-notice .main[data-primary=true]{background:var(--ink);color:var(--paper)}
.dsh-sdk-notice .main:hover{filter:brightness(.94)}
.dsh-sdk-notice.panel[data-single=true] .top{position:absolute;z-index:1;right:4px;top:3px;padding:4px}
.dsh-sdk-notice.panel[data-single=true] .list{padding-top:5px}
.dsh-sdk-notice.panel[data-single=true] .identity{grid-template-columns:34px auto 1fr;padding-right:32px;gap:3px 10px}
.dsh-sdk-notice.panel[data-single=true] img{grid-row:span 2;width:34px;height:34px;border-radius:10px}
.dsh-sdk-notice.panel[data-single=true] b{grid-column:2/-1;font-size:14px;font-weight:600}
.dsh-sdk-notice.panel[data-single=true] .badge{max-width:none}
.dsh-sdk-notice.panel[data-single=true] .detail{margin:0 10px 6px 52px}
.dsh-sdk-notice.panel.compact[data-single=false] .identity{padding-block:5px}
.dsh-sdk-notice.panel.compact .top{padding-block:5px 1px}
.dsh-sdk-notice.panel.compact .bottom{padding-block:6px}
.dsh-sdk-notice.panel[data-single=true] button.identity:hover{background:transparent}
.dsh-sdk-notice.panel[data-single=true] button.identity:hover b{color:var(--ink)}
.dsh-sdk-notice.panel.compact .shared{padding:6px 10px}
@media(prefers-reduced-motion:no-preference){
.dsh-sdk-notice.panel:popover-open,.dsh-sdk-notice :is(.detail,.shared){animation:dsh-sdk-enter .16s ease-out}
@keyframes dsh-sdk-enter{from{opacity:0;translate:0 4px}to{opacity:1;translate:0 0}}
}
`;
