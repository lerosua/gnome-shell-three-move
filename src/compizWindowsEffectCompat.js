import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import * as ExtensionUtils from 'resource:///org/gnome/shell/misc/extensionUtils.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const LOG_PREFIX = '[three-move][compiz-compat]';
const COMPIZ_UUID = 'compiz-windows-effect@hermes83.github.com';
const COMPIZ_SCHEMA_ID = 'org.gnome.shell.extensions.com.github.hermes83.compiz-windows-effect';
const EFFECT_NAME = 'wobbly-compiz-effect';
const DEBUG = false;

function debug(message) {
    if (DEBUG)
        console.debug(`${LOG_PREFIX} ${message}`);
}

function extensionDirCandidates() {
    return [
        GLib.build_filenamev([
            GLib.get_home_dir(),
            '.local',
            'share',
            'gnome-shell',
            'extensions',
            COMPIZ_UUID,
        ]),
        GLib.build_filenamev([
            '/usr',
            'share',
            'gnome-shell',
            'extensions',
            COMPIZ_UUID,
        ]),
    ];
}

function findExtensionDir() {
    return extensionDirCandidates()
        .find(path => GLib.file_test(path, GLib.FileTest.IS_DIR)) ?? null;
}

function fileUrl(path) {
    return Gio.File.new_for_path(path).get_uri();
}

function isExtensionEnabled() {
    const extension = Main.extensionManager.lookup(COMPIZ_UUID);

    return extension?.state === ExtensionUtils.ExtensionState.ENABLED ||
        extension?.state === ExtensionUtils.ExtensionState.ACTIVE;
}

function getCompizSettings(extensionDir) {
    const schemaDir = GLib.build_filenamev([extensionDir, 'schemas']);
    const schemaSource = Gio.SettingsSchemaSource.new_from_directory(
        schemaDir,
        Gio.SettingsSchemaSource.get_default(),
        false);
    const schema = schemaSource.lookup(COMPIZ_SCHEMA_ID, true);

    if (!schema)
        throw new Error(`schema not found: ${COMPIZ_SCHEMA_ID}`);

    const Settings = Gio.Settings;

    return new Settings({settings_schema: schema});
}

export class CompizWindowsEffectCompat {
    constructor() {
        this._loadPromise = null;
        this._ready = false;
        this._WobblyEffect = null;
        this._settingsData = null;
        this._activeActors = new Set();
    }

    enable() {
        this._ensureLoaded();
    }

    disable() {
        for (const actor of this._activeActors)
            this._destroyActorEffect(actor);

        this._activeActors.clear();
    }

    begin(window) {
        if (!this._ready) {
            this._ensureLoaded();
            return false;
        }

        const actor = window?.get_compositor_private?.();

        if (!actor)
            return false;

        try {
            this._destroyActorEffect(actor);
            actor.remove_effect_by_name?.(EFFECT_NAME);
            actor.add_effect_with_name(
                EFFECT_NAME,
                new this._WobblyEffect({settingsData: this._settingsData, op: 'move'}));
            this._activeActors.add(actor);
            return true;
        } catch (error) {
            debug(`begin failed: ${error.message}`);
            return false;
        }
    }

    end(window) {
        const actor = window?.get_compositor_private?.();

        if (!actor)
            return;

        const effect = actor.get_effect?.(EFFECT_NAME);

        try {
            if (effect && typeof effect.on_end_event === 'function')
                effect.on_end_event(actor);
        } catch (error) {
            debug(`end failed: ${error.message}`);
            this._destroyActorEffect(actor);
        }

        this._activeActors.delete(actor);
    }

    cancel(window) {
        this.end(window);
    }

    _destroyActorEffect(actor) {
        const effect = actor?.get_effect?.(EFFECT_NAME);

        if (!effect)
            return;

        if (typeof effect.destroy === 'function')
            effect.destroy();
        else
            actor.remove_effect?.(effect);
    }

    _ensureLoaded() {
        if (this._ready || this._loadPromise)
            return;

        this._loadPromise = this._load()
            .catch(error => {
                debug(`disabled: ${error.message}`);
                this._loadPromise = null;
            });
    }

    async _load() {
        if (!isExtensionEnabled())
            throw new Error(`${COMPIZ_UUID} is not enabled`);

        const extensionDir = findExtensionDir();

        if (!extensionDir)
            throw new Error(`${COMPIZ_UUID} is not installed`);

        const settings = getCompizSettings(extensionDir);
        const settingsDataUrl = fileUrl(GLib.build_filenamev([
            extensionDir,
            'settings_data.js',
        ]));
        const wobblyUrl = fileUrl(GLib.build_filenamev([
            extensionDir,
            'src',
            'effects',
            'wobbly.js',
        ]));
        const [{SettingsData}, {WobblyEffect}] = await Promise.all([
            import(settingsDataUrl),
            import(wobblyUrl),
        ]);

        this._settingsData = new SettingsData(settings);
        this._WobblyEffect = WobblyEffect;
        this._ready = true;
    }
}
