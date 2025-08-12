const INPUT = {
    sensitivity: 1.0,
    keys: {
        up: false,
        down: false
    }
};

function initializeInput() {
    // Only add gameplay input listeners (thrust controls)
    document.addEventListener('keydown', handleGameplayKeyDown);
    document.addEventListener('keyup', handleGameplayKeyUp);
}

function initializeGlobalInput() {
    // Always-active input listeners (menu navigation, restart)
    document.addEventListener('keydown', handleGlobalKeyDown);
}

function handleGlobalKeyDown(event) {
    switch(event.key) {
        case ' ':
        case 'Spacebar': // For older browsers
            if (window.game) {
                if (window.game.state === 'menu') {
                    window.game.startLevel();
                } else if (window.game.state === 'levelComplete') {
                    if (window.game.currentLevelIndex < window.game.getTotalLevels() - 1) {
                        window.game.nextLevel();
                    } else {
                        window.game.currentLevelIndex = 0;
                        window.game.startLevel();
                    }
                }
            }
            event.preventDefault();
            break;
        case 'r':
        case 'R':
            // Don't interfere with Cmd+R (browser refresh)
            if (event.metaKey || event.ctrlKey) {
                return; // Let browser handle it
            }
            if (window.game && window.game.state === 'playing') {
                window.game.restartLevel();
            }
            event.preventDefault();
            break;
    }
}

function handleGameplayKeyDown(event) {
    switch(event.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            INPUT.keys.up = true;
            event.preventDefault();
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            INPUT.keys.down = true;
            event.preventDefault();
            break;
    }
}

function handleGameplayKeyUp(event) {
    switch(event.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            INPUT.keys.up = false;
            event.preventDefault();
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            INPUT.keys.down = false;
            event.preventDefault();
            break;
    }
}

function getManualThrust() {
    let thrust = 0;
    if (INPUT.keys.up) {
        thrust += INPUT.sensitivity;
    }
    if (INPUT.keys.down) {
        thrust -= INPUT.sensitivity;
    }
    return thrust;
}

function cleanupInput() {
    document.removeEventListener('keydown', handleGameplayKeyDown);
    document.removeEventListener('keyup', handleGameplayKeyUp);
    INPUT.keys.up = false;
    INPUT.keys.down = false;
}