import Clutter from 'gi://Clutter';

const LOG_PREFIX = '[three-move][gesture-probe]';

const TOUCHPAD_EVENT_TYPES = new Set([
    Clutter.EventType.TOUCHPAD_HOLD,
    Clutter.EventType.TOUCHPAD_PINCH,
    Clutter.EventType.TOUCHPAD_SWIPE,
]);

const PHASE_NAMES = new Map(Object.entries(Clutter.TouchpadGesturePhase)
    .map(([name, value]) => [value, name]));

const EVENT_TYPE_NAMES = new Map(Object.entries(Clutter.EventType)
    .map(([name, value]) => [value, name]));

function safeCall(target, methodNames) {
    for (const methodName of methodNames) {
        const method = target?.[methodName];

        if (typeof method !== 'function')
            continue;

        try {
            return method.call(target);
        } catch (error) {
            return `error:${error.message}`;
        }
    }

    return null;
}

function safeCallPair(target, methodNames) {
    for (const methodName of methodNames) {
        const method = target?.[methodName];

        if (typeof method !== 'function')
            continue;

        try {
            const value = method.call(target);

            if (Array.isArray(value))
                return value;

            return [value];
        } catch (error) {
            return [`error:${error.message}`];
        }
    }

    return null;
}

function enumName(names, value) {
    if (value === null || value === undefined)
        return 'n/a';

    return names.get(value) ?? String(value);
}

function formatPair(value) {
    if (!value)
        return 'n/a';

    return value.map(item => item === null || item === undefined
        ? 'n/a'
        : String(item)).join(',');
}

function getEventType(event) {
    return safeCall(event, ['type', 'get_type', 'get_event_type']);
}

function getDeviceName(device) {
    return safeCall(device, ['get_device_name', 'get_name']) ?? 'n/a';
}

export class GestureProbe {
    constructor() {
        this._filterId = 0;
        this._seenPrototype = false;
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

        Clutter.event_remove_filter(this._filterId);
        console.log(`${LOG_PREFIX} disabled filter=${this._filterId}`);
        this._filterId = 0;
    }

    _handleEvent(...args) {
        const event = args.find(arg => getEventType(arg) !== null) ?? args[args.length - 1];
        const eventType = getEventType(event);

        if (!TOUCHPAD_EVENT_TYPES.has(eventType))
            return Clutter.EVENT_PROPAGATE;

        this._logEvent(event, eventType);

        return Clutter.EVENT_PROPAGATE;
    }

    _logEvent(event, eventType) {
        const phase = safeCall(event, [
            'get_gesture_phase',
            'get_touchpad_gesture_phase',
        ]);
        const fingerCount = safeCall(event, [
            'get_touchpad_gesture_finger_count',
            'get_gesture_finger_count',
            'get_finger_count',
        ]);
        const motionDelta = safeCallPair(event, [
            'get_gesture_motion_delta',
            'get_motion_delta',
        ]);
        const coords = safeCallPair(event, [
            'get_coords',
            'get_position',
        ]);
        const sourceDevice = safeCall(event, [
            'get_source_device',
            'get_device',
        ]);
        const deviceName = sourceDevice ? getDeviceName(sourceDevice) : 'n/a';

        console.log(`${LOG_PREFIX} type=${enumName(EVENT_TYPE_NAMES, eventType)} ` +
            `phase=${enumName(PHASE_NAMES, phase)} fingers=${fingerCount ?? 'n/a'} ` +
            `delta=${formatPair(motionDelta)} coords=${formatPair(coords)} ` +
            `device=${deviceName}`);

        if (!this._seenPrototype) {
            this._seenPrototype = true;
            const prototype = Object.getPrototypeOf(event);
            const names = prototype
                ? Object.getOwnPropertyNames(prototype).sort().join(',')
                : 'n/a';

            console.log(`${LOG_PREFIX} event-prototype=${names}`);
            console.log(`${LOG_PREFIX} event-string=${event}`);
        }
    }
}
