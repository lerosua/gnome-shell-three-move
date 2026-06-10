import Clutter from 'gi://Clutter';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {WindowMover} from './windowMover.js';

const LOG_PREFIX = '[three-move][gesture-router]';
const MOVE_FINGER_COUNT = 3;
const WORKSPACE_FINGER_COUNT = 4;
const WORKSPACE_SWITCH_THRESHOLD_PX = 100;
const WORKSPACE_HORIZONTAL_BIAS = 1.2;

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
        this._reserved = false;
        this._workspaceActive = false;
        this._workspaceAccumulatedX = 0;
        this._workspaceAccumulatedY = 0;
        this._mover = new WindowMover();
        this._handleEvent = this._handleEvent.bind(this);
    }

    enable() {
        if (this._filterId)
            return;

        this._filterId = Clutter.event_add_filter(global.stage, this._handleEvent);
        console.log(`${LOG_PREFIX} enabled event filter=${this._filterId}`);
    }

    disable() {
        if (this._active)
            this._cancel();
        else if (this._reserved)
            this._releaseReserved();
        else if (this._workspaceActive)
            this._cancelWorkspaceSwitch();

        if (!this._filterId)
            return;

        Clutter.event_remove_filter(this._filterId);
        console.log(`${LOG_PREFIX} disabled event filter=${this._filterId}`);
        this._filterId = 0;
    }

    _handleEvent(...args) {
        const event = args.find(arg => getEventType(arg) !== null) ?? args[args.length - 1];

        if (getEventType(event) !== Clutter.EventType.TOUCHPAD_SWIPE)
            return this._propagateEvent();

        const phase = getGesturePhase(event);

        if (this._workspaceActive)
            return this._handleWorkspaceSwitchEvent(event, phase);

        if (!this._active && !this._reserved) {
            const fingerCount = getFingerCount(event);

            if (fingerCount === WORKSPACE_FINGER_COUNT)
                return this._beginWorkspaceSwitch(event, phase);

            if (fingerCount !== MOVE_FINGER_COUNT)
                return this._propagateEvent();

            if (!this._begin(event, phase))
                return this._reserveOrDelegate(phase);
        }

        if (this._reserved) {
            if (phase === Clutter.TouchpadGesturePhase.END ||
                phase === Clutter.TouchpadGesturePhase.CANCEL)
                this._releaseReserved();

            return Clutter.EVENT_STOP;
        }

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

    _propagateEvent() {
        return Clutter.EVENT_PROPAGATE;
    }

    _reserveOrDelegate(phase) {
        if (!this._canReserve())
            return this._propagateEvent();

        if (phase === Clutter.TouchpadGesturePhase.END ||
            phase === Clutter.TouchpadGesturePhase.CANCEL)
            return Clutter.EVENT_STOP;

        this._reserved = true;
        console.log(`${LOG_PREFIX} reserved exact three-finger gesture`);
        return Clutter.EVENT_STOP;
    }

    _beginWorkspaceSwitch(event, phase) {
        if (!this._canSwitchWorkspace())
            return this._propagateEvent();

        if (phase === Clutter.TouchpadGesturePhase.END ||
            phase === Clutter.TouchpadGesturePhase.CANCEL)
            return Clutter.EVENT_STOP;

        this._workspaceActive = true;
        this._workspaceAccumulatedX = 0;
        this._workspaceAccumulatedY = 0;
        console.log(`${LOG_PREFIX} begin four-finger workspace phase=${phaseName(phase)}`);

        if (phase !== Clutter.TouchpadGesturePhase.BEGIN)
            this._updateWorkspaceSwitch(event);

        return Clutter.EVENT_STOP;
    }

    _handleWorkspaceSwitchEvent(event, phase) {
        switch (phase) {
        case Clutter.TouchpadGesturePhase.BEGIN:
            break;
        case Clutter.TouchpadGesturePhase.UPDATE:
            this._updateWorkspaceSwitch(event);
            break;
        case Clutter.TouchpadGesturePhase.END:
            this._endWorkspaceSwitch();
            break;
        case Clutter.TouchpadGesturePhase.CANCEL:
            this._cancelWorkspaceSwitch();
            break;
        default:
            this._updateWorkspaceSwitch(event);
            break;
        }

        return Clutter.EVENT_STOP;
    }

    _updateWorkspaceSwitch(event) {
        const delta = getMotionDelta(event);

        if (!delta || delta.length < 2)
            return;

        const [dx, dy] = delta;

        if (typeof dx !== 'number' || typeof dy !== 'number')
            return;

        this._workspaceAccumulatedX += dx;
        this._workspaceAccumulatedY += dy;
    }

    _endWorkspaceSwitch() {
        const absX = Math.abs(this._workspaceAccumulatedX);
        const absY = Math.abs(this._workspaceAccumulatedY);

        if (absX >= WORKSPACE_SWITCH_THRESHOLD_PX &&
            absX >= absY * WORKSPACE_HORIZONTAL_BIAS) {
            const direction = this._workspaceAccumulatedX < 0
                ? Meta.MotionDirection.RIGHT
                : Meta.MotionDirection.LEFT;

            this._switchWorkspace(direction);
        }

        this._clearWorkspaceSwitch();
        console.log(`${LOG_PREFIX} end four-finger workspace`);
    }

    _cancelWorkspaceSwitch() {
        this._clearWorkspaceSwitch();
        console.log(`${LOG_PREFIX} cancel four-finger workspace`);
    }

    _clearWorkspaceSwitch() {
        this._workspaceActive = false;
        this._workspaceAccumulatedX = 0;
        this._workspaceAccumulatedY = 0;
    }

    _switchWorkspace(direction) {
        const activeWorkspace = global.workspace_manager.get_active_workspace();
        const targetWorkspace = activeWorkspace?.get_neighbor(direction);

        if (!targetWorkspace || targetWorkspace === activeWorkspace)
            return;

        Main.wm.actionMoveWorkspace(targetWorkspace);
        console.log(`${LOG_PREFIX} switch workspace direction=${direction}`);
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

    _canReserve() {
        if ((Main.actionMode & Shell.ActionMode.NORMAL) === 0)
            return false;

        if (Main.overview?.visible)
            return false;

        if ((Main.modalCount ?? 0) > 0)
            return false;

        return true;
    }

    _canStart() {
        if (!this._canReserve())
            return false;

        return true;
    }

    _canSwitchWorkspace() {
        return this._canReserve();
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

    _releaseReserved() {
        this._reserved = false;
        console.log(`${LOG_PREFIX} released reserved gesture`);
    }
}
