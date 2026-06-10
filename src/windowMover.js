import Meta from 'gi://Meta';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const DEAD_ZONE_PX = 8;
const SENSITIVITY = 1;

function distance(x, y) {
    return Math.sqrt(x * x + y * y);
}

function getFrameRect(window) {
    const rect = window.get_frame_rect();

    return {
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
    };
}

function getWorkArea(window) {
    const monitorIndex = window.get_monitor();
    const workArea = Main.layoutManager.getWorkAreaForMonitor(monitorIndex);

    return {
        x: workArea.x,
        y: workArea.y,
        width: workArea.width,
        height: workArea.height,
    };
}

function clamp(value, lower, upper) {
    return Math.min(Math.max(value, lower), upper);
}

function isMaximized(window) {
    if (typeof window.is_maximized === 'function')
        return window.is_maximized();

    if (typeof window.get_maximized === 'function')
        return window.get_maximized() !== 0;

    return window.maximized_horizontally || window.maximized_vertically;
}

function canMoveWindow(window) {
    if (!window)
        return false;

    if (window.get_window_type() !== Meta.WindowType.NORMAL)
        return false;

    if (window.is_fullscreen())
        return false;

    if (isMaximized(window))
        return false;

    if (window.minimized)
        return false;

    if (!window.showing_on_its_workspace())
        return false;

    if (typeof window.allows_move === 'function' && !window.allows_move())
        return false;

    return true;
}

export class WindowMover {
    constructor(visualEffect = null) {
        this._window = null;
        this._startFrame = null;
        this._workArea = null;
        this._accumulatedX = 0;
        this._accumulatedY = 0;
        this._started = false;
        this._visualEffect = visualEffect;
    }

    canMove(window) {
        return canMoveWindow(window);
    }

    begin(window) {
        if (!this.canMove(window))
            return false;

        this._window = window;
        this._startFrame = getFrameRect(window);
        this._workArea = getWorkArea(window);
        this._accumulatedX = 0;
        this._accumulatedY = 0;
        this._started = false;
        this._visualEffect?.begin(window);

        return true;
    }

    update(dx, dy) {
        if (!this._window)
            return;

        this._accumulatedX += dx * SENSITIVITY;
        this._accumulatedY += dy * SENSITIVITY;

        if (!this._started) {
            if (distance(this._accumulatedX, this._accumulatedY) < DEAD_ZONE_PX)
                return;

            this._started = true;
        }

        const maxX = this._workArea.x + this._workArea.width - this._startFrame.width;
        const maxY = this._workArea.y + this._workArea.height - this._startFrame.height;
        const x = clamp(Math.round(this._startFrame.x + this._accumulatedX),
            this._workArea.x, Math.max(this._workArea.x, maxX));
        const y = clamp(Math.round(this._startFrame.y + this._accumulatedY),
            this._workArea.y, Math.max(this._workArea.y, maxY));

        this._window.move_frame(true, x, y);
    }

    end() {
        this._visualEffect?.end(this._window);
        this._clear();
    }

    cancel() {
        if (this._window && this._startFrame) {
            this._window.move_frame(true, this._startFrame.x, this._startFrame.y);
        }

        this._visualEffect?.cancel(this._window);
        this._clear();
    }

    _clear() {
        this._window = null;
        this._startFrame = null;
        this._workArea = null;
        this._accumulatedX = 0;
        this._accumulatedY = 0;
        this._started = false;
    }
}
