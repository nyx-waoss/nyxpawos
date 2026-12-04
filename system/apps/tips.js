console.log('Current: apps/tips.js');
window.AppMetadata = window.AppMetadata || {};
window.AppMetadata.tips = {
    displayName: 'Tips',
    icon: 'assets/apps/tips.png',
    version: '1.0.0',
    author: 'Nyx_Waoss'
};

//Codigo aqui:

function tips_hideAllPages(){
    const tspages = document.querySelectorAll('.tips_page');
    tspages.forEach(page => {
        page.classList.add('hidden');
    });
}

async function tips_gotoPage(page) {
    tips_hideAllPages();
    try {
        document.getElementById(`tips_page_${page}`).classList.remove('hidden');
    } catch(e) {
        document.getElementById(`tips_page_pagenotfound`).classList.remove('hidden');
    }
}

window.tipsSetPageTo = function(inpage) {
    if (!AppManager.loadedApps.has('tips')) {
        AppManager.loadApp('tips').then(() => {
            setTimeout(() => {
                tips_gotoPage(inpage);
            }, 70);
        });
        return;
    }

    tips_gotoPage(inpage);
};



//Codigo arriba ⬆️⬆️

function init_tips() {
    console.log('Initiating tips...');
    tips_gotoPage('home');
}

function cleanup_tips() {
    console.log('Cleaning tips...');
    tips_gotoPage('home');
}

window.scriptReady('tips');
//template version 3.0

//=========================================================
//Uso de requests:

/*const WINDOW_ID = 'win_appname'; //CAMBIAR NOMBRE DE VARIABLE!!
function solicitarFullscreen() {
    isFullscreen = !isFullscreen;
    window.parent.postMessage({
        action: 'fullscreen', <-- puede cambairse
        windowId: WINDOW_ID,
        enable: isFullscreen
    }, '*');
}*/

//puede ser:
// 'fullscreen'
// 'maximize'/'restore'
// launch 
// logout
// kill
// addtoappbar