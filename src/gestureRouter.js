import Clutter from 'gi://Clutter';
import Shell from 'gi://Shell';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {WindowMover} from './windowMover.js';

const LOG_PREFIX = '[three-move][gesture-router]';
const MOVE_FINGER_COUNT = 3;

const PHASE_NAMES = new Map(Object.entries(Clutter.TouchpadGesturePhase)
    .map(([name, value]) => [value, name]));

function safeCall(target, methodNames) {
    for (const methodName of methodNames) {
        const method = target?.[methodName];

        if (typeof method !== 'function')
            continue;

        try {
            return method.call(target);
        } catch (error) {
            console.debug(`${LOG_PREFIX} ${methodName} failed: ${error.message}`);
        }
    }

    return null;
}

function safeCallPair(target, methodNames) {
    const value = safeCall(target, methodNames);

    if (Array.isArray(value))
        return value;

    if (value === null || value === undefined)
        return null;

    return [value];
}

function getEventType(event) {
    return safeCall(event, ['type', 'get_type', 'get_event_type']);
}

function getGesturePhase(event) {
    return safeCall(event, [
        'get_gesture_phase',
        'get_touchpad_gesture_phase',
    ]);
}

function getFingerCount(event) {
    return safeCall(event, [
        'get_touchpad_gesture_finger_count',
        'get_gesture_finger_count',
        'get_finger_count',
    ]);
}

function getMotionDelta(event) {
    return safeCallPair(event, [
        'get_gesture_motion_delta_unaccelerated',
        'get_gesture_motion_delta',
        'get_motion_delta',
    ]);
}

function phaseName(phase) {
    return PHASE_NAMES.get(phase) ?? String(phase);
}

export class GestureRouter {
    constructor() {
        this._filterId = 0;
        this._active = false;
        this._mover = new WindowMover();
        this._handleEvent = this._handleEvent.bind(this);
    }

    enable() {
        if (this._filterId)
            return;

        this._filterId = Clutter.event_add_filter(global.stage, this._handleEvent);
        console.log(`${LOG_PREFIX} enabled filter=${this._filterId}`);
    }

    disable() {
        if (!this._filterId)
            return;

        if (this._active)
            this._cancel();

        Clutter.event_remove_filter(this._filterId);
        console.log(`${LOG_PREFIX} disabled filter=${this._filterId}`);
        this._filterId = 0;
    }

    _handleEvent(...args) {
        const event = args.find(arg => getEventType(arg) !== null) ?? args[args.length - 1];

        if (getEventType(event) !== Clutter.EventType.TOUCHPAD_SWIPE)
            return Clutter.EVENT_PROPAGATE;

        if (getFingerCount(event) !== MOVE_FINGER_COUNT) {
            if (this._active) {
                this._cancel();
                return Clutter.EVENT_STOP;
            }

            return Clutter.EVENT_PROPAGATE;
        }

        const phase = getGesturePhase(event);

        if (!this._active && !this._begin(event, phase))
            return Clutter.EVENT_PROPAGATE;

        switch (phase) {
        case Clutter.TouchpadGesturePhase.BEGIN:
            break;
        case Clutter.TouchpadGesturePhase.UPDATE:
            this._update(event);
            break;
        case Clutter.TouchpadGesturePhase.END:
            this._end();
            break;
        case Clutter.TouchpadGesturePhase.CANCEL:
            this._cancel();
            break;
        default:
            this._update(event);
            break;
        }

        return Clutter.EVENT_STOP;
    }

    _begin(event, phase) {
        if (!this._canStart())
            return false;

        const window = global.display.focus_window;

        if (!this._mover.begin(window))
            return false;

        this._active = true;
        console.log(`${LOG_PREFIX} begin phase=${phaseName(phase)} window=${window.get_title()}`);

        if (phase !== Clutter.TouchpadGesturePhase.BEGIN)
            this._update(event);

        return true;
    }

    _canStart() {
        if ((Main.actionMode & Shell.ActionMode.NORMAL) === 0)
            return false;

        if (Main.overview?.visible)
            return false;

        if ((Main.modalCount ?? 0) > 0)
            return false;

        return true;
    }

    _update(event) {
        const delta = getMotionDelta(event);

        if (!delta || delta.length < 2)
            return;

        const [dx, dy] = delta;

        if (typeof dx !== 'number' || typeof dy !== 'number')
            return;

        this._mover.update(dx, dy);
    }

    _end() {
        this._mover.end();
        this._active = false;
        console.log(`${LOG_PREFIX} end`);
    }

    _cancel() {
        this._mover.cancel();
        this._active = false;
        console.log(`${LOG_PREFIX} cancel`);
    }
}
