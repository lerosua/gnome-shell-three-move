import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {GestureProbe} from './src/gestureProbe.js';

export default class ThreeMoveExtension extends Extension {
    enable() {
        this._gestureProbe = new GestureProbe();
        this._gestureProbe.enable();
    }

    disable() {
        this._gestureProbe?.disable();
        this._gestureProbe = null;
    }
}
