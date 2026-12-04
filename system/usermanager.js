console.log("Current: usermanager.js");
/*
usermanager es un archivo necesario del sistema el cual administra y reconoce los usuarios del sistema, este usuario permite iniciar sesion en cada usuario y guardar sus configuraciones por separado.
Sin este archivo, ni siquiera podrias iniciar sesion
*/

window.SysVar = window.SysVar || {};
SysVar.lockedSession = true;
console.log('session locked')

// Codigo de cifrado sacado de IA porque ni idea de como se hace:

async function hashPassword(password, salt = null) {
    // Si no se provee salt, generar uno nuevo
    if (!salt) {
        const saltArray = crypto.getRandomValues(new Uint8Array(16));
        salt = Array.from(saltArray)
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');
    }

    const encoder = new TextEncoder();
    const data = encoder.encode(password + salt);

    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');

    return {
        hash: hashHex,
        salt: salt
    };
}

async function verifyPassword(inputPassword, storedHash, storedSalt) {
    const result = await hashPassword(inputPassword, storedSalt);
    return result.hash === storedHash;
}
//==================================================================

function applyUserAccentColor(newcolor) {
    const color = newcolor || 'rgb(0, 145, 255)';
    SysVar.currentuser.accentColor = color;
    document.documentElement.style.setProperty('--current-accent-color', color);
}

async function sysAskLoginPassword(user) {
    loginin_user = user;
    const userData = sysUsers[loginin_user];

    if (!userData) {
        console.warn(`sysAskLoginPassword: user "${user}" does not exist`);
        showAlertBox('msgbox_err', `El usuario "${user}" no existe`, {as_win:true, icon:'❌'});
        return { success: false, message: 'El usuario no existe' };
    }

    const userDiv = document.querySelector(`[data-username="${user}"]`);
    const loginText = userDiv?.querySelector('.loginscr_logintext');
    if (loginText) loginText.textContent = 'Iniciando sesion...';

    try {
        document.documentElement.requestFullscreen();
    } catch(e) {
        console.log('Fullscreen not available:', e);
    }

    const hasNoPassword = (userData.passwordHash === undefined &&
                          (userData.password === undefined || userData.password === ''))
                       || (userData.passwordHash !== undefined &&
                          userData.passwordSalt !== undefined &&
                          await verifyPassword('', userData.passwordHash, userData.passwordSalt));

    if (hasNoPassword) {
        const result = await attemptLogin(user, '');

        setTimeout(() => {
            loginscr.classList.add('hidden');
            showAppBar();
            showTopBar();
        }, 700);

        return result;
    } else {
        askForPasswordWin.style.zIndex = 9005;
        askForPasswordWin.style.removeProperty('opacity');
        askForPasswordWin.classList.remove('hidden');
        setTimeout(() => {
            askForPasswordWin.classList.add('window_anim_open');
        }, 10);
        loginscrPassInput.focus();
        return { success: false, message: 'Esperando contraseña' };
    }
}

function sysclosesesion() {
    hideAppBar();
    hideTopBar();
    sysComQuitTasks();
    SysVar.lockedSession = true;
    SysVar.currentuser.user = 'system';
    SysVar.currentuser.dName = 'System';
    SysVar.currentuser.accentColor = 'rgb(0, 145, 255)';
    applyUserAccentColor('rgb(0, 145, 255)');
    SysVar.currentuser.permissions = 'system';
    SysVar.devMode = false;
    SysVar.loggedUsers = SysVar.loggedUsers.filter(u => u !== SysVar.currentuser.user);
    setTimeout(() => {
        const allLoginTexts = document.querySelectorAll('.loginscr_logintext');
        allLoginTexts.forEach(text => {
            text.textContent = 'Iniciar sesion';
        });
        
        loginscr.classList.remove('hidden');
        loginscrPassInput.value = '';
    }, 400);
}

function syslockscr() {
    const currentUser = SysVar.currentuser.user;
    SysVar.windowsBeforeLock[currentUser] = [];

    document.querySelectorAll('.window:not(.hidden)').forEach(win => {
        SysVar.windowsBeforeLock[currentUser].push(win.id);
        win.classList.add('hidden');
    });

    SysVar.userBeforeLock = currentUser;

    hideAppBar();
    hideTopBar();
    SysVar.lockedSession = true;
    sysResetInactivityBrightness();
    setTimeout(() => {
        const allLoginTexts = document.querySelectorAll('.loginscr_logintext');
        allLoginTexts.forEach(text => {
            text.textContent = 'Iniciar sesion';
        });

        SysVar.loggedUsers.forEach(username => {
            const userDiv = document.querySelector(`[data-username="${username}"]`);
            if (userDiv) {
                const loginText = userDiv.querySelector('.loginscr_logintext');
                if (loginText) {
                    loginText.textContent = 'Sesion activa';
                }
            }
        });
        
        loginscr.classList.remove('hidden');
        loginscrPassInput.value = '';
    }, 400);
}

const loginscrBtnLogin = document.getElementById('loginscr-btn_login');
const loginscrBtnCancel = document.getElementById('loginscr-btn_cancel');
const loginscrPassInput = document.getElementById('loginscr_passwordinput');

loginscrBtnCancel.addEventListener('click', () => {
    const userDiv = document.querySelector(`[data-username="${loginin_user}"]`);
    const loginText = userDiv.querySelector('.loginscr_logintext');

    askForPasswordWin.classList.remove('window_anim_open');
    setTimeout(() => {
        askForPasswordWin.classList.add('hidden');
        askForPasswordWin.style.removeProperty('opacity');
    }, 200);
    
    loginText.textContent = 'Iniciar sesion';
});

async function attemptLogin(username, password) {
    const userData = sysUsers[username];

    if (!userData) {
        return { success: false, message: 'El usuario no existe' };
    }

    if (!SysVar.sessionAutoStart.includes('session')) {
        console.error('Session not found');
        return { success: false, message: 'Session not found' };
    }

    const isLegacyUser = userData.password !== undefined &&
                         userData.passwordHash === undefined;

    let loginSuccess = false;

    if (isLegacyUser) {
        loginSuccess = (password === userData.password);

        if (loginSuccess) {
            console.log(`[Security Warning] ${username} has old password system! Auto-migrating to hash...`);
            const { hash, salt } = await hashPassword(password);
            userData.passwordHash = hash;
            userData.passwordSalt = salt;
            delete userData.password;
            localStorage.setItem('sysUsers', JSON.stringify(sysUsers));
            console.log(`${username}'s password successfully migrated to hash.`);
        }
    } else if (userData.passwordHash !== undefined) {
        loginSuccess = await verifyPassword(password, userData.passwordHash, userData.passwordSalt);
    } else {
        loginSuccess = (password === '' || password === undefined);
    }

    if (!loginSuccess) {
        return { success: false, message: 'Contraseña incorrecta' };
    }

    if (userData.permlevel === undefined) {
        userData.permlevel = 'user';
        if (username === 'user') {
            userData.permlevel = 'admin';
        }
        localStorage.setItem('sysUsers', JSON.stringify(sysUsers));
    }

    loginin_user = username;

    SysVar.currentuser.user = username;
    SysVar.currentuser.dName = userData.displayName;
    SysVar.currentuser.accentColor = userData.accentColor;
    applyUserAccentColor(userData.accentColor);
    SysVar.currentuser.permissions = userData.permlevel;

    if (['dev', 'unsafe', 'system'].includes(SysVar.currentuser.permissions)) {
        SysVar.devMode = true;
    } else {
        SysVar.devMode = false;
    }

    SysVar.lockedSession = false;

    const userWallpaper = sysUsers[username]?.wallpaper;
    syssetwallpaperto(userWallpaper || 'default');

    setTimeout(() => {
        const restoringUser = username;
        if (SysVar.windowsBeforeLock[restoringUser]?.length > 0) {
            SysVar.windowsBeforeLock[restoringUser].forEach(winId => {
                const win = document.getElementById(winId);
                if (win) win.classList.remove('hidden');
            });
            delete SysVar.windowsBeforeLock[restoringUser];
        }
        SysVar.userBeforeLock = null;
    }, 1000);

    if (!SysVar.loggedUsers.includes(username)) {
        SysVar.loggedUsers.push(username);
    }

    return { success: true, message: 'Login exitoso' };
}

async function tryLoginToUser() {
    if (!sysUsers[loginin_user]) {
        // Ya no crashea, solo muestra error en UI
        const userDiv = document.querySelector(`[data-username="${loginin_user}"]`);
        if (userDiv) {
            userDiv.querySelector('.loginscr_logintext').textContent = 'Usuario no encontrado';
        }
        return;
    }

    const userDiv = document.querySelector(`[data-username="${loginin_user}"]`);
    const loginText = userDiv.querySelector('.loginscr_logintext');

    const result = await attemptLogin(loginin_user, loginscrPassInput.value);

    if (result.success) {
        askForPasswordWin.classList.remove('window_anim_open');
        setTimeout(() => {
            askForPasswordWin.classList.add('hidden');
            askForPasswordWin.style.removeProperty('opacity');
        }, 200);

        setTimeout(() => {
            loginscr.classList.add('hidden');
            showAppBar();
            showTopBar();
            loginText.textContent = 'Iniciar sesion';
            loginscrPassInput.value = '';
            document.getElementById('loginscr_options_dp').classList.add('hidden');

            SysVar.logonAutoStart.forEach(launch_item => {
                const lastSlash = launch_item.lastIndexOf("/");
                const autolaunch_dir = launch_item.substring(0, lastSlash);
                const autolaunch_filename = launch_item.substring(lastSlash + 1);
                window.fs.execFile(autolaunch_filename, autolaunch_dir);
            });

            if (localStorage.getItem('sysStartupConfig') === 'ShowSTAlert') {
                showAlertBox('msgbox_warning_icon', 'El sistema no se apago correctamente. Esto puede dañar el sistema o la computadora, si lees este mensaje entonces probablemente tu computadora esta bien, pero si esto sucede muy seguido si puede tener consecuencias graves.');
                setTimeout(() => {
                    createNotification('assets/warn.webp','Advertencia','El sistema no se apago correctamente.');
                },400);
                localStorage.setItem('sysStartupConfig', 'none');
            }

            if (localStorage.getItem('sysStartupConfig') === 'ShowBSODAlert') {
                showAlertBox('msgbox_warning', 'Ocurrio un fallo critico del sistema, quieres reportar este error?', {as_win:true,icon:"⚠️"});
                localStorage.setItem('sysStartupConfig', 'none');
            }

            if (localStorage.getItem('sysStartupConfig') === 'NewSystem') {
                localStorage.setItem('sysStartupConfig', 'none');
                setTimeout(() => {
                    createNotification('assets/nekiri.png','Bienvenido!','Bienvenido a NyxPawOS ✨');
                },400);
            }

            if (Number(SysVar.userversion) < Number(SysVar.maxversion)) {
                SysVar.userversion = SysVar.maxversion;
                setTimeout(() => {
                    createNotification('assets/update.png','Actualizacion',`Sistema actualizado automaticamente a NyxPawOS ${SysVar.userversion}`);
                },400);
            }

            if (!(navigator.onLine)) {
                setTimeout(() => {
                    createNotification('assets/system/wifi-error.png','Desconectado',`Conectate a internet para utilizar el sistema`);
                },400);
            }
        }, 600);

    } else {
        askForPasswordWin.classList.add('hidden');
        loginText.textContent = result.message === 'El usuario no existe' ? 'Usuario no encontrado' : 'Contraseña incorrecta!';
        loginscrPassInput.value = '';
    }
}

loginscrBtnLogin.addEventListener('click', () => {
    tryLoginToUser();
});

loginscrPassInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        tryLoginToUser();
    }
});



async function sysCreateUser(username, displayName, password, usrpermissions='user', accentColor='rgb(0, 145, 255)') {
    if (sysUsers[username]) {
        return {success: false, message: 'The username is already taken!'};
    }

    if (!username || !password) {
        return {success: false, message: 'Please enter both username and password!'};
    }

    const { hash, salt } = await hashPassword(password);

    sysUsers[username] = {
        displayName: displayName || username,
        passwordHash: hash,
        passwordSalt: salt,
        password: undefined,
        createdAt: Date.now(),
        permlevel: usrpermissions,
        accentColor: accentColor
    };

    window.fs.createFolder(username, '/home');
    window.fs.createFolder('documents', `/home/${username}`);
    window.fs.createFolder('videos', `/home/${username}`);
    window.fs.createFolder('images', `/home/${username}`);
    window.fs.createFolder('downloads', `/home/${username}`);

    addUserToLoginScreen(username);

    localStorage.setItem('sysUsers', JSON.stringify(sysUsers));
    refreshUserCards();

    return {success: true, message: 'User created successfully'};
}

function sysUserModifyPerm(username, newpermlevel) {
    sysUsers[username].permlevel = newpermlevel;
    localStorage.setItem('sysUsers', JSON.stringify(sysUsers));
}

function addUserToLoginScreen(username) {
    const user = sysUsers[username];
    const loginScreen = document.getElementById('loginscr');
    const loginDiv = document.getElementById('loginscr_userlist');

    const userDiv = document.createElement('div');
    userDiv.className = 'loginscr_account';
    userDiv.setAttribute('data-username', username);
    userDiv.onclick = () => sysAskLoginPassword(username);

    userDiv.innerHTML = `
        <i class="fi fi-ss-user"></i>
        <div class="loginscr_texts">
            <p>${user.displayName}</p>
            <p class="loginscr_logintext">Iniciar sesion</p>
        </div>
    `;

    loginDiv.appendChild(userDiv);
}

function deleteUser(username, forcedel=false) {
    if (username === 'user' && !forcedel) {
        return {success: false, message: 'Unable to delete the main user'};
    }
    if ((username === 'root' || username === 'system') && !forcedel) {
        return {success: false, message: 'Unable to delete a system user'};
    }
    if (Object.keys(sysUsers).length === 1 && !forcedel) {
        return {success: false, message: 'Unable to delete the last user'};
    }
    
    if ((username === loginin_user && !loginscr.classList.contains('hidden')) && !forcedel) {
        return {success: false, message: 'Unable to delete the logged user'};
    }

    delete sysUsers[username];
    window.fs.deleteItem(username, '/home');

    const userDiv = document.querySelector(`[data-username="${username}"]`);
    if (userDiv) {
        userDiv.remove();
    }

    localStorage.setItem('sysUsers', JSON.stringify(sysUsers));

    return {success: true, message: 'Usuario borrado'};
}

async function changePassword(username, oldPassword, newPassword) {
    const user = sysUsers[username];

    if (!user) {
        return {success: false, message: 'Usuario no encontrado!'};
    }

    let oldPassCorrect = false;

    if (user.password !== undefined) {
        oldPassCorrect = (user.password === oldPassword);
    } else {
        oldPassCorrect = await verifyPassword(oldPassword, user.passwordHash, user.passwordSalt);
    }

    if (!oldPassCorrect) {
        return {success: false, message: 'Contraseña actual incorrecta!'};
    }

    if (!newPassword || newPassword.length < 4) {
        return {success: false, message: 'La contraseña debe tener minimo 4 caracteres!'};
    }

    const { hash, salt } = await hashPassword(newPassword);
    user.passwordHash = hash;
    user.passwordSalt = salt;
    delete user.password;

    localStorage.setItem('sysUsers', JSON.stringify(sysUsers));

    return {success: true, message: 'Contraseña cambiada'};
}

function changeDisplayName(username, newDisplayName) {
    const user = sysUsers[username];

    if (!user) {
        return Promise.resolve({success: false, message: 'Usuario no encontrado!'});
    }

    if (!newDisplayName || newDisplayName.trim() === '') {
        return Promise.resolve({success: false, message: 'El nombre no puede estar vacio!'});
    }

    user.displayName = newDisplayName;

    const userDiv = document.querySelector(`[data-username="${username}"]`);
    if (userDiv) {  
        const nameElement = userDiv.querySelector('p:first-child');
        nameElement.textContent = newDisplayName;
    }

    localStorage.setItem('sysUsers', JSON.stringify(sysUsers));

    return Promise.resolve({success: true, message: 'Nombre cambiado!'});
}

function addUserCardToSettings(username) {
    const user = sysUsers[username];
    const container = document.getElementById('settings-users-container');

    const userCard = document.createElement('div');
    userCard.className = 'settings_usercard uisetting';
    userCard.setAttribute('data-username', username);

    userCard.innerHTML = `
        <i class="fi fi-ss-user"></i>
        <p>${user.displayName}</p>
        <div style="display: flex; flex-direction: row; gap: 6px;">
            <button class="btn settings-btn-deleteuser" data-username="${username}">✖</button>
            <button class="btn settings-btn-changepass" data-username="${username}">✐ Contraseña</button>
            <button class="btn settings-btn-changename" data-username="${username}">✐ Nombre</button>
        </div>
    `;

    container.appendChild(userCard);
    
}

function refreshUserCards() {
    const container = document.getElementById('settings-users-container');
    if (!container) return;
    container.innerHTML = '';

    for (let username in sysUsers) {
        addUserCardToSettings(username);
    }
}

async function settingsDeleteUser(username) {
    try {
        const confirmDelete = await showMsgBox("msgbox_info",`¿Eliminar el usuario "${username}"?`,'Eliminar', 'Cancelar');
        if (confirmDelete) {
            const result = deleteUser(username)
            if (result.success) {
                const userCard = document.querySelector(`.settings_usercard[data-username="${username}"]`);
                if (userCard) {
                    userCard.remove();
                }
                showAlertBox('msgbox_success_icon','Usuario eliminado');
            } else {
                showAlertBox('msgbox_err_icon','Error al eliminar usuario: ' + result.message);
            }
        }
    } catch (error) {
        console.error('Failed to delete user: ', error);
        showAlertBox('msgbox_err_icon', 'No se pudo borrar el usuario');
    }
}

async function settingsChangePassword(username) {
    try {
        const user = sysUsers[username];

        const oldPass = await showPromptMsgBox('msgbox_password1', `Contraseña actual de ${user.displayName}`, 'Siguiente', 'Cancelar');
        if (!oldPass.confirmed) return;

        const newPass = await showPromptMsgBox('msgbox_password2', 'Contraseña nueva', 'Siguiente', 'Cancelar');
        if (!newPass.confirmed || !newPass.value) return;

        const confirmPass = await showPromptMsgBox('msgbox_password3', 'Confirmar contraseña', 'Confirmar', 'Cancelar');
        if (!confirmPass.confirmed || !confirmPass.value) return;
        if (confirmPass.value !== newPass.value) {
            showAlertBox('msgbox_err_icon','Las contraseñas no coinciden');
            return;
        }

        const result = changePassword(username, oldPass.value, newPass.value);
        showAlertBox('msgbox_success_icon',`Contraseña cambiada.`);
    } catch (error) {
        console.error('Failed to change password: ', error);
        showAlertBox('msgbox_err_icon', 'No se pudo cambiar la contraseña');
    }
}

async function settingsChangeDisplayName(username, newName) {
    try {
        const user = sysUsers[username];

        const newDSName = await showPromptMsgBox('msgbox_modname', `Nuevo nombre para ${user.displayName}`, 'Confirmar', 'Cancelar');
        if (!newDSName.confirmed || !newDSName.value) return;

        const result = changeDisplayName(username, newDSName.value);

        if (result.success) {
            const userCard = document.querySelector(`.settings_usercard[data-username="${username}"]`);
                if (userCard) {
                    const nameElement = userCard.querySelector('p');
                    nameElement.textContent = newDSName.value;
                }
                showAlertBox('msgbox_success_icon',`Nombre cambiado.`);
        } else {
            showAlertBox('msgbox_success_icon',`Nombre cambiado.`);
        }
        refreshUserCards();
    } catch (error) {
        console.error('Failed to change name: ', error);
        showAlertBox('msgbox_err_icon', 'No se pudo cambiar el nombre');
    }
}



const sysaskfornewuserdataBtnLogin = document.getElementById('sysaskfornewuserdata-btn_login');
const sysaskfornewuserdataBtnCancel = document.getElementById('sysaskfornewuserdata-btn_cancel');
const winSysAskForNewUserData = document.getElementById('win_sysaskfornewuserdata');

const settingsNewuserUsernameinput = document.getElementById('settings_newuser_usernameinput');
const settingsNewuserDisplaynameinput = document.getElementById('settings_newuser_displaynameinput');
const settingsNewuserPasswordinput = document.getElementById('settings_newuser_passwordinput');

function sysAskForNewUserData() {
    winSysAskForNewUserData.style.removeProperty('opacity');
    winSysAskForNewUserData.classList.remove('hidden');
    setTimeout(() => { 
        winSysAskForNewUserData.classList.add('window_anim_open');
    }, 10);
    winSysAskForNewUserData.style.height = '460px';
    winSysAskForNewUserData.style.width = '440px';
}

sysaskfornewuserdataBtnCancel.addEventListener('click', () => {
    winSysAskForNewUserData.classList.remove('window_anim_open');
    setTimeout(() => {
        winSysAskForNewUserData.classList.add('hidden');
        winSysAskForNewUserData.style.removeProperty('opacity');
    }, 200);
});

sysaskfornewuserdataBtnLogin.addEventListener('click', () => {
    sysCreateUser(settingsNewuserUsernameinput.value, settingsNewuserDisplaynameinput.value, settingsNewuserPasswordinput.value);
    refreshUserCards();
    winSysAskForNewUserData.classList.remove('window_anim_open');
    setTimeout(() => {
        winSysAskForNewUserData.classList.add('hidden');
        winSysAskForNewUserData.style.removeProperty('opacity');
    }, 200);
});

(function migrateAccentColor() {
    let changed = false;
    for (const username in sysUsers) {
        if (!sysUsers[username].accentColor) {
            sysUsers[username].accentColor = 'rgb(0, 145, 255)';
            changed = true;
            console.log(`[Migration] accentColor added to user: ${username}`);
        }
    }
    if (changed) localStorage.setItem('sysUsers', JSON.stringify(sysUsers));
})();

function changeUserAccentColor(username, newcolor) {
    const user = sysUsers[username];
    if (!user) return { success:false, message:'User does not exists' };

    user.accentColor = newcolor;
    localStorage.setItem('sysUsers', JSON.stringify(sysUsers));

    if (username === SysVar.currentuser.user) {
        applyUserAccentColor(newcolor);
    }

    return { success:true, message:'Color modified' };
}

window.scriptReady('usermanager');

/*

ABRIR:
askForPasswordWin.style.removeProperty('opacity');
askForPasswordWin.classList.remove('hidden');
setTimeout(() => {
    askForPasswordWin.classList.add('window_anim_open');
}, 10);



CERRAR:
winAskfile.classList.remove('window_anim_open');
setTimeout(() => {
    winAskfile.classList.add('hidden');
    winAskfile.style.removeProperty('opacity');
}, 200);

*/