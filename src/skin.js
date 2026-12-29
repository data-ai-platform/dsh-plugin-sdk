export default `
.dsh-sdk-notice {
 --fg:light-dark(#18222d,#f0f5fa);--sub:light-dark(#566474,#bdc8d3);--paper:light-dark(white,#20242b);--edge:light-dark(#e4e9ed,#3c434d);--ink:light-dark(#006c60,#71e1c7);--tint:light-dark(#eaf7f3,#193d38);--hover:light-dark(#f1f4f5,#303842);color:var(--fg);
}
.dsh-sdk-notice,.dsh-sdk-notice *{box-sizing:border-box;font:13px/1.46 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;letter-spacing:normal;text-align:left}
.dsh-sdk-notice button,.dsh-sdk-notice .translate{cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:6px 9px;border-radius:8px;color:inherit;background:transparent;border:0;font-weight:500;text-align:center}
.dsh-sdk-notice button:hover,.dsh-sdk-notice .translate:hover{background:var(--hover)}
.dsh-sdk-notice button:focus-visible,.dsh-sdk-notice .translate:focus-within{outline:2px solid var(--ink)}
.dsh-sdk-notice svg,.dsh-sdk-notice img{flex:none}
.dsh-sdk-notice .entry{padding:4px 8px;white-space:nowrap;border-radius:20px;font-weight:550;color:var(--ink);background:var(--tint)}
.dsh-sdk-notice .entry:hover,.dsh-sdk-notice .entry[aria-expanded=true]{box-shadow:inset 0 0 0 1px #11867633;background:var(--tint)}
.dsh-sdk-notice .num{font-size:11px;font-weight:650;min-width:16px;text-align:center;background:var(--ink);color:var(--paper);border-radius:12px}
.dsh-sdk-notice.panel{position:fixed;inset:auto;margin:0;padding:0;background:linear-gradient(165deg,color-mix(in srgb,var(--tint) 70%,transparent),transparent 48%),var(--paper);border:1px solid var(--edge);border-radius:17px;box-shadow:0 12px 36px -8px #15253526,0 2px 6px #15253509;overflow:auto;overscroll-behavior:contain;z-index:99999}
.dsh-sdk-notice.panel:popover-open{display:flex;flex-direction:column}
.dsh-sdk-notice :is(.top,.bottom,.item,.row){display:flex;align-items:center;gap:8px}
.dsh-sdk-notice .top{padding:13px 12px 6px 17px;flex:none;gap:3px}
.dsh-sdk-notice .top>svg{width:18px;height:18px;color:var(--ink);margin-right:6px}
.dsh-sdk-notice .top strong{font-size:14px;font-weight:640;flex:1;overflow-wrap:anywhere}
.dsh-sdk-notice .top button,.dsh-sdk-notice .translate{color:var(--sub);position:relative;padding:7px}
.dsh-sdk-notice .translate select{position:absolute;inset:0;width:100%;opacity:0;cursor:pointer}
.dsh-sdk-notice .list{overflow:auto;padding:0 17px;min-height:54px;max-height:340px}
.dsh-sdk-notice .item{padding:10px 0;align-items:flex-start;gap:10px}
.dsh-sdk-notice .item+.item{border-top:1px solid var(--edge)}
.dsh-sdk-notice img{width:27px;height:27px;border-radius:8px}
.dsh-sdk-notice .item div{min-width:0;overflow-wrap:anywhere}
.dsh-sdk-notice .row{justify-content:space-between;flex-wrap:wrap;gap:4px}
.dsh-sdk-notice .row b{flex:1 1 146px;font-size:13px;font-weight:610}
.dsh-sdk-notice .row i{display:inline-flex;align-items:center;gap:3px;color:var(--ink);font-size:11px;font-weight:550}
.dsh-sdk-notice .row i[data-tone=important]{color:light-dark(#945600,#ffcc84)}
.dsh-sdk-notice .row i svg{width:13px;height:13px;stroke-width:2.4}
.dsh-sdk-notice .item small,.dsh-sdk-notice .footnote,.dsh-sdk-notice .expanded{text-wrap:pretty;display:block;color:var(--sub);font-size:12px;line-height:1.55;margin-top:4px;overflow-wrap:anywhere}
.dsh-sdk-notice .footnote,.dsh-sdk-notice .expanded{background:var(--hover);padding:8px 11px;border-radius:9px;margin:3px 0 7px}
.dsh-sdk-notice .expanded{font-variant-numeric:tabular-nums;margin:7px 0 0}
.dsh-sdk-notice .progress{height:4px;background:var(--hover);border-radius:6px;overflow:hidden;margin-top:6px}
.dsh-sdk-notice .progress span{display:block;height:100%;background:var(--ink)}
.dsh-sdk-notice .bottom{flex:none;justify-content:space-between;padding:9px 16px 13px 10px}
.dsh-sdk-notice .minor{color:var(--sub);font-size:12px}
.dsh-sdk-notice .main{background:var(--ink);color:var(--paper);font-weight:600;padding:6px 16px;border-radius:9px}
.dsh-sdk-notice .main:hover{background:color-mix(in srgb,var(--ink) 89%,var(--fg))}
.dsh-sdk-notice.panel[data-single=true] .top img{width:34px;height:34px;margin-right:7px;border-radius:10px}
.dsh-sdk-notice.panel[data-single=true] .top{align-items:flex-start;padding-top:17px}
.dsh-sdk-notice.panel[data-single=true] .top strong{padding-right:3px}
.dsh-sdk-notice.panel[data-single=true] .item{padding:0 0 5px}
.dsh-sdk-notice.panel[data-single=true] .item small{font-size:13px;margin-top:4px}
.dsh-sdk-notice .identity{flex:1;min-width:0;overflow-wrap:anywhere}
.dsh-sdk-notice.panel[data-single=true] .list{min-height:33px}
.dsh-sdk-notice.panel.compact[data-single=false] .item{padding:6px 0}
.dsh-sdk-notice.panel.compact .top{padding-block:6px 2px}
.dsh-sdk-notice.panel.compact .bottom{padding-block:5px 8px}
@media(prefers-reduced-motion:no-preference){.dsh-sdk-notice.panel:popover-open{animation:dshSdkShow .15s ease-out;transform-origin:80% bottom}@keyframes dshSdkShow{from{opacity:0;transform:translateY(4px) scale(.99)}}.dsh-sdk-notice button:active{transform:scale(.98)}}
@media(max-width:760px){.dsh-sdk-notice .entry .caption{display:none}}
`;
