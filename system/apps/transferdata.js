console.log('Current: apps/transferdata.js');
window.AppMetadata = window.AppMetadata || {};
window.AppMetadata.transferdata = {
    displayName: 'Transferencia de Datos',
    icon: 'assets/apps/imagedownloader.png',
    version: '1.0.0',
    author: 'Nyx_Waoss'
};

//Codigo aqui:

function transferdata_hideAllPages(){
    const tfpages = document.querySelectorAll('.transferdata_page');
    const tfsteps = document.querySelectorAll('.transferdata_step_circle');
    tfpages.forEach(page => {
        page.classList.add('hidden');
    });
    tfsteps.forEach(step => {
        step.classList.remove('colored');
    });
}

async function transferdata_gotoPage(page) {
    transferdata_hideAllPages();
    document.getElementById(`transferdata_${page}`).classList.remove('hidden');
    document.getElementById(`transferdata_steppg_${page}`).classList.add('colored');

    if (page === 'transfer') {
        const transfer_docs = document.getElementById('transferdata_checkbox_docs').checked;
        const transfer_config = document.getElementById('transferdata_checkbox_config').checked;
        await transfermgr_downloadDataFile(transfer_docs, transfer_config);
        setTimeout(()=>{
            transferdata_gotoPage('end');
        },800)
    }
}



//Codigo arriba ⬆️⬆️

function init_transferdata() {
    console.log('Initiating transferdata...');
    transferdata_gotoPage('info');
}

function cleanup_transferdata() {
    console.log('Cleaning transferdata...');
}

window.scriptReady('transferdata');
//template version 3.1

//=========================================================
//Uso de requests:

/*const transferdata_WINDOW_ID = 'win_transferdata'; //CAMBIAR NOMBRE DE VARIABLE!!
function solicitarFullscreen() {
    isFullscreen = !isFullscreen;
    window.parent.postMessage({
        action: 'fullscreen', //<-- puede cambairse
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

//Cambiar todas las referencias de transferdata por el nombre de la app

/*
CLEANUP OBLIGATORIO: todo lo que se crea, se destruye :D
*/