console.log("Current: apps/terminal.js");
window.AppMetadata = window.AppMetadata || {};
window.AppMetadata.terminal = {
    displayName: 'Terminal',
    icon: '../../assets/apps/terminal/2.png',
    version: '1.0.0',
    author: 'Nyx_Waoss'
};

let terminalInput = null;
let terminalPrint = null;

function addLine(line) {
    const newLine = document.createElement('p');
    newLine.textContent = line;
    terminalPrint.appendChild(newLine);
    terminalPrint.scrollTop = terminalPrint.scrollHeight;
}

function addMLines(linesArray) {
    const fragment = document.createDocumentFragment();
    linesArray.forEach(line => {
        const newLine = document.createElement('p');
        newLine.textContent = line;
        fragment.appendChild(newLine);
    });
    terminalPrint.appendChild(fragment);
    terminalPrint.scrollTop = terminalPrint.scrollHeight;
}

function updateCursor() {
    document.getElementById('terminal_placetext').textContent = sysReqFlCursor();
}

async function _runCommandInternal(incommand) {
    updateCursor();

    const result = await sysPostCmd(incommand);

    if (result.special === 'clear') {
        terminalPrint.innerHTML = '';
    } else if (result.rawHtml) {
        if (result.rawHtml.mode === 'add') {
            terminalPrint.innerHTML += result.rawHtml.html;
        } else if (result.rawHtml.mode === 'set') {
            terminalPrint.innerHTML = result.rawHtml.html;
        }
    } else {
        addMLines(result.lines);
    }

    terminalInput.value = '';
    updateCursor();
}

window.runCommand = function(incommand) {
    if (!AppManager.loadedApps.has('terminal')) {
        AppManager.loadApp('terminal').then(() => {
            setTimeout(() => { _runCommandInternal(incommand); }, 70);
        });
        return;
    }
    _runCommandInternal(incommand);
};

function init_terminal() {
    terminalInput = document.getElementById('terminalin');
    terminalPrint = document.getElementById('terminalprint');

    terminalInput.addEventListener('keydown', function(event) {
        if (event.key === 'Enter') {
            _runCommandInternal(terminalInput.value);
        }
    });
}

function cleanup_terminal() {
    console.log('Cleaning terminal...');
    terminalPrint.innerHTML = '';
}

window.scriptReady('terminal');