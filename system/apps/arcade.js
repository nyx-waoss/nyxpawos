console.log("Current: apps/arcade.js");
window.AppMetadata = window.AppMetadata || {};
window.AppMetadata.arcade = {
    displayName: 'Arcade',
    icon: '../../assets/apps/arcade.png',
    version: '1.0.0',
    author: 'Nyx_Waoss'
};

const arcade_iframe = document.getElementById('arcadeiframe');

function init_arcade(){
    SysVar.preventSleepScreen = true;
    arcade_iframe.src = 'arcade.html';
}

function cleanup_arcade() {
    console.log('Cleaning arcade...');
    
    arcade_iframe.src = 'arcade.html';

    SysVar.preventSleepScreen = false;
}

window.scriptReady('arcade');