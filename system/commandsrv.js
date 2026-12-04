console.log("[NyxPawOS] Current: commandsrv.js");

window.SysVar = window.SysVar || {};

let askingToExec = false;
let evalToExec = '';
let permissions = '$';
let printLines = [];

let terminal_loggedIn = false;

function parseArgs(input) {
    const args = [];
    let current = '';
    let inQuotes = false;
    let quoteChar = '';

    for (let i = 0; i < input.length; i++) {
        const char = input[i];
        if (inQuotes) {
            if (char === quoteChar) inQuotes = false;
            else current += char;
        } else if (char === '"' || char === "'") {
            inQuotes = true;
            quoteChar = char;
        } else if (char === ' ') {
            if (current.length > 0) { args.push(current); current = ''; }
        } else {
            current += char;
        }
    }
    if (current.length > 0) args.push(current);
    return args;
}

async function tryTerminalLogin(username, password) {
    const loginresult = await attemptLogin(username, password);
    if (loginresult.success) {
        terminal_loggedIn = true;
        return {success: true, message: "Success"};
    } else {
        terminal_loggedIn = false;
        return {success: false, message: loginresult.message};
    }
}

function sysReqFlCursor() {
    return `${SysVar.currentuser.user}@device:${window.fs.getCurrentDirectory()} ${permissions} `;
}

// sysPostCmd returns { lines: [...], rawHtml: {mode, html} | null, special: 'clear'|null }
async function sysPostCmd(incommand, from = 'terminalapp') {
    let out = [];
    let rawHtml = null;
    let special = null;

    const parsed = parseArgs(incommand);
    const command = parsed[0];

    if (!terminal_loggedIn && command !== 'login') {
        return { lines: ['Error: Not logged in.', 'Please, run "login" and enter your username & password.'], rawHtml, special };
    }

    if (!incommand.includes('jscom')) {
        if (incommand.includes('<') && incommand.includes('>')) {
            if (!SysVar.devMode) {
                return { lines: ['Comando bloqueado: El comando contiene una etiqueta HTML, activa el modo desarrollador para permitir!'], rawHtml, special };
            } else if (!incommand.includes('runxss')) {
                return { lines: ['Usa el comando runxss para inyectar HTML'], rawHtml, special };
            }
        }
    }

    const args = parsed.slice(1);
    out.push(`> ${incommand}`);

    if (command === 'y' || command === 'Y') {
        if (permissions === '#') {
            if (askingToExec) {
                try {
                    const result = eval(evalToExec);
                    if (result !== undefined) out.push(String(result));
                } catch (e) {
                    out.push(`[Error] ${e.message}`);
                }
                evalToExec = '';
                askingToExec = false;
            } else {
                out.push('No command to execute.');
            }
            return { lines: out, rawHtml, special };
        } else {
            return { lines: ['Not enough permissions. Use "asroot" to switch to root mode.'], rawHtml, special };
        }
    }
    askingToExec = false;
    evalToExec = '';

    if (command === 'runxss') {
        if (SysVar.devMode) {
            const htmlCode = args.slice(1).join(' ');
            if (htmlCode.includes('<') && htmlCode.includes('>')) {
                if (args[0] === '-add') rawHtml = { mode: 'add', html: htmlCode };
                else if (args[0] === '-set') rawHtml = { mode: 'set', html: htmlCode };
            } else {
                out.push('Ingresa codigo HTML valido para ejecutarlo');
            }
        } else {
            out.push('Activa el modo desarrollador para inyectar HTML');
        }

    } else if (command === 'help') {
        printLines = [
            '==== File System Commands ====',
            'ls: List information about the FILEs (the current directory by default).',
            'cd: Change the shell working directory.',
            'mkdir: Create a new directory',
            'rm: Delete a file',
            'touch: Create a new file',
            'cat: Open a file in the terminal',
            'pwd: Show the current directory',
            'cp: Copy a file or directory',
            'mv: Move a file or directory',
            ' ',
            '==== Other Commands ====',
            'help: muestra esta ayuda',
            'comhelp "comando": muestra ayuda detallada sobre un comando en especifico',
            'clear: limpia la terminal',
            'neofetch: muestra informacion del sistema',
            'whoami: muestra el username y hostname',
            'crashtest: inicia un crasheo de prueba',
            'exec "appname": abre la aplicacion con el ID ingresado',
            'modEl "element": modifica las propiedades del elemento ingresado',
            'taskmgr "args": abre o cierra aplicaciones con el administrador de tareas',
            'devMode --set 1: Activa el modo desarrollador/experimental',
            'devMode --set 0: Desactiva el modo desarrollador/experimental',
            'runxss --args HTML: ejecuta codigo HTML en la terminal',
            'eval code: ejecuta codigo javascript en la terminal',
            'notify content: muestra una notificacion del sistema',
            'export element --type file: Guarda el contenido de un elemento en un archivo en "/"',
            'request type action windowId enable: Hace una request con la informacion ingresada',
            'asroot: ingresar al modo root',
            'asuser: ingresar al modo usuario',
            'echo: imprime el texto ingresado despues del comando echo',
            'adduser: create a user',
            'deluser: delete a user',
            'killservice: kill or stop a system service',
            'newobj: create and add a new system object',
            'login: login system and run commands',
            ' ',
            '==== Debug Commands ====',
            'leaklisteners: Leak listeners',
            'spikelag: Inject X lag spikes',
            'freeze: Crash/freeze an app',
            'funny: ????',
            ' ',
            ' '
        ];
        out.push(...printLines);

    } else if (command === 'ls') {
        if (args[0] === '-l') {
            out.push(`==== Files in ${window.fs.getCurrentDirectory()} ====`, `Name   | Size   | Owner`);
            window.fs.returnFSArray().forEach(file => out.push(`${file.filename} | ${file.size} | ${file.owner}`));
        } else {
            out.push(`==== Files in ${window.fs.getCurrentDirectory()} ====`);
            window.fs.returnFSArray().forEach(file => out.push(file.filename));
        }

    } else if (command === 'cd') {
        if (args[0] === '~') {
            window.fs.setDirectory('/home/user');
        } else {
            const cdDir = args.join(' ');
            if (cdDir.startsWith('/')) window.fs.setDirectory(cdDir);
            else window.fs.changeDirectory(cdDir);
        }

    } else if (command === 'mkdir') {
        if (!args[0]) out.push("mkdir: missing operand");
        else {
            const result = window.fs.createFolder(args[0]);
            if (!result) out.push(`mkdir: cannot create directory '${args[0]}'`);
        }

    } else if (command === 'touch') {
        if (!args[0]) out.push("touch: missing operand");
        else {
            const result = window.fs.createFile(args[0], '');
            if (!result) out.push(`touch: cannot create file '${args[0]}'`);
        }

    } else if (command === 'cat') {
        if (!args[0]) out.push("cat: missing operand");
        else {
            const result = window.fs.openFile(args[0]);
            if (result === null || result === false) out.push(`cat: ${args[0]}: No such file or directory`);
            else out.push(result);
        }

    } else if (command === 'rm') {
        let recursive = args.includes('-r');
        let force = args.includes('-f');
        let targets = args.filter(arg => !arg.startsWith('-'));

        if (targets.length === 0) {
            out.push("rm: missing operand");
        } else {
            targets.forEach(target => {
                let dir = window.fs.getCurrentDirectory();
                let name = target;

                if (target.startsWith('/')) {
                    const parts = target.split('/');
                    name = parts.pop();
                    dir = parts.join('/') || '/';
                }

                const fullPath = target.startsWith('/') ? target : dir + '/' + name;

                if (window.fs.isFolder(fullPath)) {
                    if (recursive) {
                        window.fs.deleteItem(name, dir);
                        out.push(`Removed directory: ${target}`);
                    } else {
                        out.push(`rm: cannot remove '${target}': Is a directory`);
                    }
                } else if (window.fs.isFile(fullPath)) {
                    window.fs.deleteItem(name, dir);
                } else {
                    if (!force) out.push(`rm: cannot remove '${target}': No such file or directory`);
                }
            });
        }

    } else if (command === 'pwd') {
        out.push(window.fs.getCurrentDirectory());

    } else if (command === 'clear') {
        special = 'clear';

    } else if (command === 'neofetch') {
        printLines = [
            '⠀     ⠀⠀⠀⠀⢠⣒⣤⠤⣀⣀⠀',
            '⠀     ⠀⠠⣒⢤⠋⠂⠈⡷⠒⠒⣗⠢⡀⠀⠀⠀⠀',
            '⠀     ⢠⠋⠀⡇⠀⠀⣰⠁⠀⢀⡼⠠⣱⠀⠀⠀ ⠀       NyxPaw OS',
            '⠀     ⢈⠀⠀⣧⣀⣠⣏⢀⠴⠋⠉⠙⡟⡄⠀        ⠀⠀Public Alpha',
            `     ⠀⠘⣄⢠⠟⠉⠉⢻⡎⠀⠀⠀⣸⠇⢸⠀⠀      ⠀  ${SysVar.userversion}`,
            '⠀     ⢀⠜⡏⠁⠀⠀⠀⣧⣀⣠⠾⠋⠀⡜⠀⠀ ⠀    ',
            '     ⠀⡜⠀⠁⠀⠀⠀⠀⠘⣷⠀⠀⡠⠊⠀⠀            OS-Type = 64Bits',
            '     ⠀⠹⣁⡤⢾⡀⠀⠀⢠⠏⠀⡐⠁⠀⠀⠀⠀⠀⠀        Kernel: NekoKS 1.0 (Web Based)',
            '⠀     ⠀⠃⢴⠀⠉⠒⠚⠃⠀⢠⠁⠀⠀⠀⠀⠀⠀⠀         CPU: Intel Core i7-11800H',
            '     ⠀⢸⠀⠈⠁⠀⠀⠀⠀⠀⡎⠀      ⠀          RAM: 16GB',
            '⠀     ⢸⠀⠀⠀⠀⠀⠀⠀⢠⠁⠀⠀⠀⠀  ⠀          Storage: 1TB',
            '⠀     ⠸⠀⠀⠀⠀⠀⠀⠀⢸⠀⠀                              ⠀⠀',
            '⠀     ⠸⠀⠀⠀⠀⠀⠀⠀⢸⠀⠀        ⠀⠀⠀  ⠀⠀⠀Based on NyxPaw Core',
            '      ⠀⠤⠤⠤⠤⠤⠤⠤⠤          ⠀⠀⠀⠀⠀⠀   Made by Nyx_waoss',
            '',
            '                                     Hostname: device',
            `                                     Username: ${SysVar.currentuser.user}`,
            '',
            '-----------------------------------------------------------------------',
            '',
            ''
        ];
        out.push(...printLines);

    } else if (command === 'whoami') {
        out.push(`${SysVar.currentuser.user}@device`);

    } else if (command === 'shutdown') {
        if (args[0] === '--now') {
            out.push('Apagando NyxPaw...');
            sysshutdown(false);
        } else {
            const shutdownTime = args[0];
            setTimeout(() => { sysshutdown(false); }, shutdownTime);
        }

    } else if (command === 'reboot') {
        if (args[0] === '--now') {
            out.push('Reiniciando NyxPaw...');
            sysrestart(false);
        } else if (args[0] === '--mode') {
            const mode = args[1];
            out.push(`Reiniciando en modo ${mode}...`);
            hideTopBar();
            hideAppBar();
            sysComQuitTasks();
            localStorage.setItem('sys_status', 'off');
            setTimeout(() => { window.location.href = `index.html?mode=${mode}`; }, 2200);
        } else if (args[0] === '--recovery') {
            out.push(`Reiniciando en modo recovery...`);
            hideTopBar();
            hideAppBar();
            sysComQuitTasks();
            localStorage.setItem('sys_status', 'off');
            setTimeout(() => { window.location.href = `safe/safeboot.html`; }, 2200);
        } else {
            const shutdownTime = args[0];
            setTimeout(() => { sysrestart(false); }, shutdownTime);
        }

    } else if (command === 'crashtest') {
        sysBsod('U-UCS-TCM', 'Crash test initiated by user');

    } else if (command === 'modEl') {
        if (args[0] === 'desktopBG') {
            if (args[1] === 'prop.backgroundImage') {
                document.documentElement.style.setProperty('--wallpaper', `url('${args[2]}')`);
                document.body.style.backgroundSize = 'cover';
                out.push(`Background set to: ${args[2]}`);
            }
        } else if (args[0] === 'loginScr') {
            if (args[1] === 'prop.bypass') {
                document.getElementById('loginscr')?.classList.add('hidden');
            }
        } else if (args[0] === 'systemContent') {
            if (args[1] === '--html') {
                out.push('Loading...');
                try {
                    const contentToReplace = String(window.fs.openFile(args[2], '/'));
                    if (!contentToReplace) throw new Error(`File not found or content invalid. File content: ${contentToReplace}`);
                    document.body.innerHTML = contentToReplace;
                } catch (error) {
                    out.push('Failed.', String(error));
                    return { lines: out, rawHtml, special };
                }
                out.push('Success.');
            } else {
                out.push(args[1] + ' is not valid as a type of importable file.');
            }
        } else {
            out.push('El elemento "' + args[0] + '" no se encontro como elemento modificable');
        }
        out.push('Done');

    } else if (command === 'exec') {
        sysExecApp(args[0]);

    } else if (command === 'jscom') {
        out.push('Comando bloqueado: jscom ya no es soportado, use eval en su lugar.');

    } else if (command === 'taskmgr') {
        if (args[0] === '--new') {
            sysExecApp(args[1]);
            out.push('Tarea "' + args[1] + '" creada');
        } else if (args[0] === '--allClose') {
            sysComQuitTasks();
        } else if (args[0] === '--quit') {
            AppManager.unloadApp(args[1]);
        } else if (args[0] === '--forcequit') {
            AppManager.forceUnloadApp(args[1]);
        } else {
            out.push('El argumento "' + args[0] + '" no existe como argumento valido!');
        }

    } else if (command === 'comhelp') {
        out.push(...sysComHelp(args[0]));

    } else if (command === 'devMode') {
        if (args[0] === '--set') {
            if (args[1] === '1') SysVar.devMode = true;
            else if (args[1] === '0') SysVar.devMode = false;
            else out.push(args[1] + ' is invalid, type 1 or 0');
        } else {
            out.push(args[0] + ' is not a valid argument.');
        }

    } else if (command === 'eval') {
        const evalStart = incommand.indexOf('eval ');
        evalToExec = evalStart !== -1 ? incommand.slice(evalStart + 5) : args.join(' ');
        if (SysVar.flagAlwaysAllowEvals) {
            try {
                const result = eval(evalToExec);
                if (result !== undefined) out.push(String(result));
            } catch (e) {
                out.push(`[Error] ${e.message}`);
            }
        } else {
            askingToExec = true;
            out.push('[WARNING] You are about to execute arbitrary code:', 'This operation may affect system integrity', 'Proceed only if you understand the consequences.', ' ', 'Type "y" to proceed: ');
        }

    } else if (command === 'notify') {
        const notifyText = args.join(' ');
        createNotification('assets/apps/Terminal/4.png', SysVar.currentuser.dName, notifyText);

    } else if (command === 'export') {
        if (args[0] === 'systemContent') {
            if (args[1] === '--html') {
                out.push('Exporting systemContent as a html file...');
                try {
                    window.fs.createFile(args[2], document.body.innerHTML, '/');
                } catch (error) {
                    out.push('Failed.', String(error));
                    return { lines: out, rawHtml, special };
                }
                out.push('Success.', `filename: ${args[2]}`, 'route: /');
            } else {
                out.push(args[1] + ' is not valid as a type of exportable file.');
            }
        } else {
            out.push(args[0] + ' not found as an exportable element.');
        }

    } else if (command === 'request') {
        if (args[0] === '--local') {
            window.parent.postMessage({ action: args[1], windowId: args[2], enable: args[3] }, '*');
            out.push('Done.');
        } else {
            out.push(args[0] + ' not found as a request type.');
        }

    } else if (command === 'asroot') {
        permissions = '#';
    } else if (command === 'asuser') {
        permissions = '$';
    } else if (command === 'echo') {
        out.push(args.join(' '));

    } else if (command === 'adduser') {
        if (permissions === '#') {
            if (!args[0]) { out.push("username is required", 'Use the following format: adduser username displayname password permissions'); return { lines: out, rawHtml, special }; }
            if (!args[1]) { out.push("displayname is required", 'Use the following format: adduser username displayname password permissions'); return { lines: out, rawHtml, special }; }
            if (!args[2]) { out.push("password is required", 'Use the following format: adduser username displayname password permissions'); return { lines: out, rawHtml, special }; }
            const userCreationResult = await sysCreateUser(args[0], args[1], args[2], args[3] || 'user');
            if (userCreationResult.success) out.push(`User ${args[0]} created successfully.`);
            else out.push(`Failed to create user: ${userCreationResult.message}`);
        } else {
            out.push(`Failed to create user: Not enought permissions`);
        }

    } else if (command === 'deluser') {
        if (permissions === '#') {
            if (!args[0]) { out.push("username is required"); return { lines: out, rawHtml, special }; }
            if (args[0] === '-f') {
                const r = deleteUser(args[1], true);
                out.push(r.success ? `User ${args[1]} deleted successfully.` : `Failed to delete user: ${r.message}`);
            } else {
                const r = deleteUser(args[0]);
                out.push(r.success ? `User ${args[0]} deleted successfully.` : `Failed to delete user: ${r.message}`);
            }
        } else {
            out.push(`Failed to delete user: Not enought permissions`);
        }

    } else if (command === 'spikelag') {
        const count = parseInt(args[0]) || 3;
        let i = 0;
        const spam = setInterval(() => {
            _rafLast = performance.now() - 1000;
            if (++i >= count) clearInterval(spam);
        }, 500);
        out.push(`Injecting ${count} lag spikes...`);

    } else if (command === 'leaklisteners') {
        const rate = parseInt(args[0]) || 50;
        setInterval(() => {
            for (let i = 0; i < rate; i++) document.body.addEventListener('mousemove', () => {});
        }, 100);
        out.push(`Leaking ${rate} listeners/100ms... (use clear to stop UI)`);

    } else if (command === 'killservice') {
        if (permissions === '#') {
            sysCloseServiceById(args[0]);
            out.push(`Service '${args[0]}' killed.`);
        } else {
            out.push('Not enough permissions.');
        }

    } else if (command === 'newobj') {
        if (permissions === '#') {
            if (args[0] === 'window') {
                const ghost = document.createElement('div');
                ghost.className = 'window';
                ghost.id = `win_ghost_${Date.now()}`;
                ghost.style.cssText = 'width:300px;height:200px;top:100px;left:100px;z-index:9999';
                ghost.innerHTML = '<div class="grab"><span class="grab-title">Window</span><button class="grab-btn">X</button></div>';
                document.body.appendChild(ghost);
                window.initNewWindow(ghost);
                out.push(`New ${args[0]} spawned: ${ghost.id}`);
            } else {
                out.push('Unknown object');
            }
        } else {
            out.push('Not enough permissions.');
        }

    } else if (command === 'funny') {
        if (args[0] === 'flip') {
            const body = document.body;
            if (body.style.transform === 'rotate(180deg)') {
                body.style.transform = '';
                body.style.transition = '';
                out.push('Unflipped.');
            } else {
                body.style.transition = 'transform 1s ease';
                body.style.transform = 'rotate(180deg)';
                out.push('( ˘ ³˘)');
            }
        } else if (args[0] === 'gravity') {
            const gravityLoop = setInterval(() => {
                document.querySelectorAll('.window:not(.hidden):not(.win-max)').forEach(win => {
                    const top = parseInt(win.style.top) || win.offsetTop;
                    const maxTop = window.innerHeight - win.offsetHeight - 4;
                    if (top < maxTop) win.style.top = Math.min(top + 8, maxTop) + 'px';
                });
            }, 16);
            out.push('Gravity enabled. type "funny gravity" again to disable.');
            if (window._gravityLoop) {
                clearInterval(window._gravityLoop);
                window._gravityLoop = null;
                out.push('Gravity disabled.');
            } else {
                window._gravityLoop = gravityLoop;
            }
        } else if (args[0] === 'dvd') {
            if (window._bounceLoop) {
                clearInterval(window._bounceLoop);
                window._bounceLoop = null;
                out.push('Bounce stopped.');
                return { lines: out, rawHtml, special };
            }
            const velocities = new Map();
            window._bounceLoop = setInterval(() => {
                document.querySelectorAll('.window:not(.hidden):not(.win-max)').forEach(win => {
                    if (!velocities.has(win.id)) velocities.set(win.id, { vx: (Math.random()-0.5)*6, vy: (Math.random()-0.5)*6 });
                    let { vx, vy } = velocities.get(win.id);
                    let x = parseInt(win.style.left) || win.offsetLeft;
                    let y = parseInt(win.style.top) || win.offsetTop;
                    x += vx; y += vy;
                    if (x <= 0 || x + win.offsetWidth >= window.innerWidth) vx *= -1;
                    if (y <= 0 || y + win.offsetHeight >= window.innerHeight) vy *= -1;
                    win.style.left = x + 'px';
                    win.style.top = y + 'px';
                    velocities.set(win.id, { vx, vy });
                });
            }, 16);
            out.push('DVD mode. type "funny dvd" again to stop.');
        } else {
            out.push('Unknown mode');
        }

    } else if (command === 'cp') {
        if (!args[0]) { out.push("Missing filename operand.", 'Use the following format: cp filename source destination'); return { lines: out, rawHtml, special }; }
        if (!args[1]) { out.push("Missing source operand.", 'Use the following format: cp filename source destination'); return { lines: out, rawHtml, special }; }
        if (!args[2]) { out.push("Missing destination operand.", 'Use the following format: cp filename source destination'); return { lines: out, rawHtml, special }; }
        out.push(`Copying ${args[0]} from ${args[1]} to ${args[2]}...`);
        try {
            window.fs.copyItem(args[0], args[1], args[2]);
            out.push('File copied successfully.');
        } catch (error) {
            out.push('Error copying file.');
        }

    } else if (command === 'mv') {
        if (!args[0]) { out.push("Missing filename operand.", 'Use the following format: mv filename source destination'); return { lines: out, rawHtml, special }; }
        if (!args[1]) { out.push("Missing source operand.", 'Use the following format: mv filename source destination'); return { lines: out, rawHtml, special }; }
        if (!args[2]) { out.push("Missing destination operand.", 'Use the following format: mv filename source destination'); return { lines: out, rawHtml, special }; }
        out.push(`Moving ${args[0]} from ${args[1]} to ${args[2]}...`);
        try {
            window.fs.moveItem(args[0], args[1], args[2]);
            out.push('File moved successfully.');
        } catch (error) {
            out.push('Error moving file.');
        }

    } else if (command === 'freeze') {
        if (args[0] === 'true') document.getElementById(`win_${args[1]}`)?.classList.add('frozen');
        else document.getElementById(`win_${args[1]}`)?.classList.remove('frozen');

    } else if (command === 'exit') {
        if (from === 'terminalapp') {
            AppManager.unloadApp('terminal');
        } else if (from === 'secondaryspace') {
            try {
                $('secondary-terminal-env').remove();
            } catch {}
            document.documentElement.style.cursor = "default";
        }

    } else if (command === 'login') {
        const tryLoginResult = await tryTerminalLogin(args[0], args[1]);
        if (tryLoginResult.success) {
            out.push('Login Successful');
        } else {
            out.push('[ERROR] ' + tryLoginResult.message);
        }

    } else if (command === 'logout') {
        terminal_loggedIn = false;
        sysclosesesion();

    } else {
        out.push('"' + incommand + '" not found.');
    }

    return { lines: out, rawHtml, special };
}

// comhelp text moved here as its own helper
function sysComHelp(topic) {
    const help = {
        clear: ['Limpia la terminal'],
        neofetch: ['Muestra informacion del sistema'],
        whoami: ['Muestra el username y hostname'],
        crashtest: ['Inicia un crasheo de prueba'],
        exec: ['Ejecuta la aplicacion que este entre comillas, por ejemplo exec "settings" abre configuracion'],
        shutdown: [
            'apaga el sistema con argumentos:',
            '--now: apaga en este momento',
            'tiempo en ms: apaga dentro del tiempo establecido',
            ' ',
            'Apaga en 3 segundos:',
            'shutdown 3000',
            'Tiempo ms ^ ',
            '                                                                        ',
        ],
        reboot: [
            'reinicia el sistema con argumentos:',
            '--now: reinicia en este momento',
            'tiempo en ms: reinicia dentro del tiempo establecido',
            '--recovery: abre el modo recuperacion',
            '--mode MODO: reinicia en un modo:',
            '--mode safe: reinicia en modo seguro',
            ' ',
            'Reinicia en 3 segundos:',
            'shutdown 3000',
            'Tiempo ms ^ ',
            '                                                                        ',
        ],
        freeze: [
            'freeze or crash a program',
            '',
            'freeze calculator app:',
            '  freeze true calc',
            'true/false ^   ^ App Name',
            '                                                                        ',
        ],
        modEl: [
            'Establece propiedades personalizadas a un elemento del sistema, por ejemplo:',
            'Cambiar el fondo de pantalla:',
            'modEl desktopBG prop.backgroundImage "https://www.sitio.com/imagen.jpeg"',
            ' Elemento ^             ^ Propiedad               fuente ^              ',
            '                                                                        ',
        ],
        jscom: [
            'Ejecuta codigo javascript en la terminal:',
            'Muesta "Hello world":',
            'jscom console.log("Hello world");',
            ' Codigo JS ^                           ',
            '                                                                        ',
        ],
        taskmgr: [
            'Crea, cierra, o fuerza el cierre de todas/una tarea o servicio, argumentos:',
            '--new: crea una tarea',
            '--quit: cierra una tarea',
            '--forcequit: fuerza el cierre de una tarea',
            '--allClose: cierra todas las tareas',
            '',
            'Cierra ajustes:',
            'taskmgr --quit "settings"',
            ' argumento ^       ^ ID de app',
            '',
            '',
            '',
        ],
        runxss: [
            'Ejecuta codigo HTML:',
            '--set: establece TODO el contenido de la terminal al html',
            '--add: agrega el codigo HTML como si fuera una linea',
            '',
            'Agrega un titulo:',
            '  runxss --set <h1>Titulo</h1>',
            'argumento ^       ^ HTML',
            '',
            '',
            '',
        ],
        eval: [
            'Ejecuta codigo Javascript:',
            'ADVERTENCIA! Use este comando solo si sabe lo que esta haciendo, de lo contrario su seguridad y su sistema se vera comprometido.',
            '',
            'Muestra "Hola" en la consola:',
            'eval console.log("Hola");',
            'codigo JS ^',
            '',
        ],
        notify: [
            'Crea y muestra una notificacion:',
            '',
            'Muestra "Notificacion prueba":',
            'notify Notificacion prueba',
            'contenido ^',
            '',
            'El titulo de la notificacion sera el nombre del usuario actual.',
            'El icono de la notificacion sera el icono de la app de terminal.',
            ''
        ],
        export: [
            'Exporta el contenido de un elemento y lu guarda en un archivo:',
            '',
            'Guarda el html del sistema:',
            'export systemContent --html archivo.txt',
            'elemento ^         tipo ^ filename ^',
            '',
            'La ubicacion del archivo siempre sera "/"',
            ''
        ],
        request: [
            'Hace una solicitud con los datos ingresados',
            '',
            'Intenta agregar la app de toybox al appbar:',
            'request --local addtoappbar win_toybox true',
            '       tipo ^  accion ^     app ^ activar ^',
            '',
            'Muchas veces se le pedira permiso al usuario primero.',
            ''
        ],
        ls: ['List information about the FILEs (the current directory by default).', ''],
        cd: ['Change the shell working directory.', '', 'Open "hello" directory', 'cd hello', ' dir ^', ''],
        mkdir: ['Create a new directory', ''],
        rm: [
            'Delete a file or directory',
            '',
            'Options:',
            '-f: ignore nonexistent files and arguments, never prompt',
            '-r: remove directories and their contents recursively',
            '',
            "By default, rm does not remove directories.  Use the --recursive (-r) option to remove each listed directory, too, along with all of its contents.",
            "",
            'Delete "hello" directory',
            'rm -r hello',
            '  r ^   ^ dir name',
            ''
        ],
        touch: ['Create a new file.', '', 'Create "hello" .txt file', 'touch hello.txt', ' filename ^', ''],
        cat: ['Open a file in the terminal.', '', 'Open "hello" .txt file', 'cat hello.txt', 'filename ^', ''],
        pwd: ['Show the current directory.', ''],
        asroot: ['Enter root mode and execute commands with administrator permissions.', ''],
        asuser: ['Enter user mode and execute commands with standard permissions.', ''],
        echo: ['Print the specified text to the terminal.', ''],
        adduser: [
            'Create a new user',
            '',
            'Create "Carlos" user:       v  permissions',
            'adduser carlos Carlos 1234 user',
            '      user ^ Name ^    ^ password',
            ''
        ],
        deluser: [
            'Delete a user',
            '',
            'Available arguments:',
            '-f: Force user delete',
            '',
            'Delete "Carlos" user:',
            'deluser carlos',
            '     user ^',
            ''
        ],
        killservice: ['Kill a service', '', 'killservice service.srv', '         service ^', ''],
        leaklisteners: ['[Info] Debug Command', '', 'Leak listeners', '', 'leaklisteners 100', '          rate ^', ''],
        spikelag: ['Inject X spike lags', '', 'spikelag 20', '   count ^', ''],
        newobj: ['Create and add a new system object', '', 'Create a window:', 'newobj window', '  object ^', ''],
        funny: ['Sooooooo funny HAHAHAHAHHA', '', 'Funny:', 'funny ???', '   ??? ^', ''],
        cp: [
            'Copy a file or directory',
            '',
            'Copy "hello.txt" form /home/user/ to /system/directory/:',
            'cp hello.txt /home/user/ /system/directory/',
            '   filename ^    ^ source       ^ destination',
            ''
        ],
        mv: [
            'Move a file or directory',
            '',
            'Move "hello.txt" form /home/user/ to /system/directory/:',
            'mv hello.txt /home/user/ /system/directory/',
            '   filename ^    ^ source       ^ destination',
            ''
        ],
        login: [
            'login and run commands',
            '',
            'login to user account:',
            '  login user 1234',
            'username ^     ^ password',
            '                                                                        ',
        ]
    };
    return help[topic] || ['Unknown command.'];
}

window.scriptReady('commandsrv');