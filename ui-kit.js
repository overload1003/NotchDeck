/* Shared visual vocabulary for every widget. Static local icons, no network assets. */
(function(root){
const paths={
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 system:'<rect x="4" y="4" width="16" height="16" rx="3"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 1v3m6-3v3M9 20v3m6-3v3M1 9h3m-3 6h3m16-6h3m-3 6h3"/>',
 timer:'<circle cx="12" cy="13" r="8"/><path d="M10 2h4m-2 0v3m5 1 2-2m-7 5v4l3 2"/>',
 notes:'<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7m-7 4h7"/>',
 terminal:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m7 9 3 3-3 3m6 0h4"/>',
 shortcuts:'<path d="M13 4h7v7m0-7-9 9M9 5H4v15h15v-5"/>',
 clipboard:'<rect x="6" y="5" width="12" height="16" rx="2"/><rect x="9" y="2" width="6" height="5" rx="1"/><path d="M9 11h6m-6 4h6"/>',
 files:'<path d="M3 6h7l2 3h9v11H3z"/>',
 storage:'<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01m5-9h5m-5 9h5"/>',
 network:'<path d="M3 8a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0m-9 4a4 4 0 0 1 6 0"/><circle cx="12" cy="20" r="1"/>',
 devtools:'<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-14-2 16"/>',
 ai:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5zM20 2v4m-2-2h4"/>',
 media:'<path d="M9 18V5l12-3v13M9 8l12-3"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="18" cy="15" rx="3" ry="2"/>',
 audio:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 servers:'<rect x="3" y="3" width="18" height="8" rx="2"/><rect x="3" y="13" width="18" height="8" rx="2"/><path d="M7 7h.01M7 17h.01M12 7h5m-5 10h5"/>',
 netbird:'<circle cx="12" cy="5" r="3"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="19" r="3"/><path d="m10 8-4 8m8-8 4 8M8 19h8"/>',
 docker:'<path d="M4 9h4V5h4v4h4v4h5c-1 5-5 8-11 8H8c-4 0-6-4-6-8h18"/><path d="M8 9v4m4-4v4"/>',
 power:'<path d="M12 2v10m-5-8a9 9 0 1 0 10 0"/>',
 tasks:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',
 stopwatch:'<circle cx="12" cy="14" r="7"/><path d="M10 2h4m-2 0v5m5 1 2-2m-7 4v4"/>',
 calculator:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8m-8 5h1m6 0h1m-8 4h1m6 0h1"/>',
 device:'<rect x="3" y="3" width="18" height="13" rx="2"/><path d="M12 16v5m-5 0h10"/>',
 processes:'<path d="M3 12h4l3-7 4 14 3-7h4"/>',
 gpu:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="4"/><path d="M5 22v-3m4 0v3m6-3v3m4-3v3"/>',
 activity:'<path d="M5 17h14l-2-4V8a5 5 0 0 0-10 0v5zM10 21h4"/>',
 actions:'<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',
 discord:'<path d="M8 6 5 5C3 9 2 13 3 17l5 2 1-2m6 0 1 2 5-2c1-4 0-8-2-12l-3 1M7 16c3 2 7 2 10 0"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/>',
 launcher:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="7"/>',
 collapse:'<path d="m6 14 6-6 6 6"/>',
 backup:'<path d="M4 5h16v15H4zM4 9h16m-8 2v6m-3-3 3 3 3-3"/>',
 updates:'<path d="M20 8a8 8 0 1 0 0 8M20 3v5h-5"/>'
};
const accents={terminal:'#96d7ad',devtools:'#96d7ad',netbird:'#a4cde9',servers:'#9bd8d2',docker:'#8abfff',network:'#8abfff',system:'#8abfff',gpu:'#8abfff',processes:'#8abfff',device:'#8abfff',storage:'#8abfff',audio:'#b2b9ff',media:'#d7b0e9',discord:'#b4b8ff',timer:'#f1cb88',stopwatch:'#f1cb88',power:'#f0bb99',notes:'#ebd0a0',files:'#ebd0a0',clipboard:'#ebd0a0',tasks:'#a5d9b9',calculator:'#a5d9b9',ai:'#c5b2f5',activity:'#f1cb88',launcher:'#a5d9b9',actions:'#a5d9b9',clock:'#a5d9b9'};
const groups={clock:'Everyday',timer:'Focus',stopwatch:'Focus',notes:'Everyday',tasks:'Everyday',calculator:'Utility',terminal:'Developer',devtools:'Developer',ai:'Developer',system:'Performance',gpu:'Performance',processes:'Performance',device:'System',storage:'System',network:'Network',netbird:'Network',docker:'Infrastructure',servers:'Infrastructure',media:'Playback',audio:'Sound',power:'Windows',discord:'Social',activity:'Activity',actions:'Automation',launcher:'Applications',links:'Applications',shortcuts:'Applications',files:'Workspace',clipboard:'Workspace','widget-search':'Navigation'};
function svg(id){const alias={links:'shortcuts','widget-search':'search',layout:'launcher',store:'launcher',appearance:'settings',behavior:'power'};return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[alias[id]||id]||paths.launcher)+'</svg>'}
function tone(text){const t=String(text).trim().toLowerCase();if(/^(remove|delete|clear (?:history|shelf|recent|completed)|stop(?: \/ reset| timer)?|shut down|restart|reset)$/.test(t))return 'danger';if(/^(open discord|open task manager|open ssh terminal|start|run|send|add|add service|save command|save connection|save channel|publish presence|capture current|choose files|check all|enable|=)$/.test(t))return 'primary';return 'secondary'}
function styleButton(b){b.dataset.tone=tone(b.textContent);return b}
function panel(id){const p=document.getElementById('panel');p.style.setProperty('--panel-accent',accents[id]||'var(--accent)');document.getElementById('panelIcon').innerHTML=svg(id);document.getElementById('panelCategory').textContent=groups[id]||'Widget';}
function tiles(){for(const t of document.querySelectorAll('#tiles [data-widget]')){const id=t.dataset.widget;if(id.startsWith('app:'))continue;t.style.setProperty('--tile-accent',accents[id]||'var(--accent)');const icon=t.querySelector('.appicon,.symbol');if(icon)icon.innerHTML=svg(id)}}
root.DeckUI={svg,accents,groups,tone,styleButton,panel,tiles};
})(globalThis);
