console.log('Current: apps/virtualenv.js');
window.AppMetadata = window.AppMetadata || {};
window.AppMetadata.virtualenv = {
    displayName: 'Virtual Environments',
    icon: '../../assets/apps/virtualenv.png',
    version: '1.0.0',
    author: 'Nyx_Waoss'
};

//Codigo aqui:

const virtualenv_iframe = document.getElementById('virtualenviframe');

//Codigo arriba ⬆️⬆️

function init_virtualenv() {
    console.log('Initiating virtualenv...');
    virtualenv_iframe.src = 'virtualenv.html';
    SysVar.preventSleepScreen = true;
}

function cleanup_virtualenv() {
    console.log('Cleaning virtualenv...');
    virtualenv_iframe.src = 'system_appload.html?img=assets/apps/virtualenv.png';
    SysVar.preventSleepScreen = false;
}

window.scriptReady('virtualenv');
//template version 2.0