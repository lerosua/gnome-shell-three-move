import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {GestureRouter} from './src/gestureRouter.js';

export default class ThreeMoveExtension extends Extension {
    enable() {
        this._gestureRouter = new GestureRouter();
        this._gestureRouter.enable();
    }

    disable() {
        this._gestureRouter?.disable();
        this._gestureRouter = null;
    }
}
