/* theme.js - sistema de temas minimo.
   Cargalo ANTES de sys.js (o al inicio de sysLoader). No depende de nada mas
   salvo de window.SysVar, que se crea si no existe. */

window.SysVar = window.SysVar || {};

const SYS_THEMES = ['dark', 'light'];   // agrega aqui el nombre de cada tema nuevo
const SYS_THEME_PREFIX = 'theme-';

/** Aplica un tema: solo cambia la clase del body. Todo lo demas lo hace el CSS. */
function sysSetTheme(name) {
    if (!SYS_THEMES.includes(name)) {
        console.warn(`[Theme] "${name}" no existe, usando dark`);
        name = 'dark';
    }
    SYS_THEMES.forEach(t => document.body.classList.remove(SYS_THEME_PREFIX + t));
    document.body.classList.add(SYS_THEME_PREFIX + name);
    SysVar.currenttheme = name;           // se sigue guardando en main.conf como antes
}

/** Color de acento (independiente del tema). Ej: sysSetAccent('rgb(0,145,255)') */
function sysSetAccent(color) {
    document.documentElement.style.setProperty('--current-accent-color', color);
    if (SysVar.currentuser) SysVar.currentuser.accentColor = color;
}

/** Reemplaza al antiguo initSysTheme(): llamalo despues de loadDataReg() */
function initSysTheme() {
    sysSetTheme(SysVar.currenttheme || 'dark');
    sysSetAccent(SysVar.currentuser?.accentColor || 'rgb(0, 145, 255)');
}

window.sysSetTheme = sysSetTheme;
window.sysSetAccent = sysSetAccent;
window.initSysTheme = initSysTheme;

/* OBLIGATORIO: sysLoader espera esta señal. Sin ella da timeout a los 10s,
   el watchdog de arranque (sys_boot_heartbeat) lo toma por un cuelgue y lanza el BSOD. */
window.scriptReady('theme');