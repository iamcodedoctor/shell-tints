import Gdk from 'gi://Gdk?version=4.0';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Mtk from 'gi://Mtk';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

function touchingWindow() {
    const panel = Main.layoutManager.panelBox;
    const bottom = panel.y + panel.height;
    const workspace = global.workspace_manager.get_active_workspace();
    const windows = global.display.sort_windows_by_stacking(workspace.list_windows());
    let topmost = null;

    for (const win of windows.reverse()) {
        if (![Meta.WindowType.NORMAL, Meta.WindowType.DIALOG,
            Meta.WindowType.MODAL_DIALOG].includes(win.get_window_type()) ||
            !win.showing_on_its_workspace() || win.is_hidden() || win.is_fullscreen())
            continue;

        const frame = win.get_frame_rect();
        if (Math.abs(frame.y - bottom) > 1 ||
            frame.x >= panel.x + panel.width || frame.x + frame.width <= panel.x)
            continue;
        if (win === global.display.focus_window)
            return win;
        topmost ??= win;
    }
    return topmost;
}

// Group similar pixels so text, borders and window controls get fewer votes.
function dominantColor(image) {
    const pixels = image.get_pixels();
    const buckets = new Map();
    let best = null;
    for (let y = 0; y < image.height; y++) {
        for (let x = 0; x < image.width; x += 2) {
            const offset = y * image.rowstride + x * image.n_channels;
            if (image.has_alpha && pixels[offset + 3] < 220)
                continue;
            const [r, g, b] = pixels.subarray(offset, offset + 3);
            const key = (r >> 4) * 256 + (g >> 4) * 16 + (b >> 4);
            let bucket = buckets.get(key);
            if (!bucket) {
                bucket = {count: 0, r: 0, g: 0, b: 0};
                buckets.set(key, bucket);
            }
            bucket.count++;
            bucket.r += r;
            bucket.g += g;
            bucket.b += b;
            if (!best || bucket.count > best.count)
                best = bucket;
        }
    }
    return best && [best.r, best.g, best.b].map(sum => Math.round(sum / best.count));
}

function sample(win) {
    const actor = win.get_compositor_private();
    // Focus can change before the client submits its first buffer.
    if (!actor?.mapped || actor.is_destroyed() || !actor.get_texture()?.get_texture())
        return null;
    const frame = win.get_frame_rect();
    const buffer = win.get_buffer_rect();
    const width = Math.min(640, Math.floor(frame.width * 0.8));
    if (width < 1 || frame.height < 12)
        return null;
    const clip = new Mtk.Rectangle({
        x: frame.x - buffer.x + Math.floor((frame.width - width) / 2),
        y: frame.y - buffer.y + 4,
        width,
        height: 8,
    });
    const surface = actor.get_image(clip);
    if (!surface)
        return null;
    const image = Gdk.pixbuf_get_from_surface(surface, 0, 0,
        surface.getWidth(), surface.getHeight());
    return image && dominantColor(image);
}

function foreground(rgb) {
    const [r, g, b] = rgb.map(value => {
        const c = value / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return luminance > 0.179 ? 'tint-dark' : 'tint-light';
}

export default class PanelTint extends Extension {
    enable() {
        this._original = Main.panel.get_style();
        this._color = null;
        this._dockStyles = new WeakMap();
        this._settings = this.getSettings();
        this._signals = [];
        const changed = this._settings.connect('changed::match-dock', () =>
            this._syncDocks(this._color));
        this._signals.push([this._settings, changed]);
        for (const [object, signal] of [
            [global.display, 'notify::focus-window'],
            [global.display, 'grab-op-end'],
            [global.workspace_manager, 'active-workspace-changed'],
            [Main.overview, 'showing'],
        ]) {
            this._signals.push([object, object.connect(signal, () => this._update())]);
        }
        // GNOME 50 clears the panel style just after emitting 'hidden'.
        this._afterOverview = 0;
        const hidden = Main.overview.connect('hidden', () => {
            if (this._afterOverview)
                return;
            this._afterOverview = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
                this._afterOverview = 0;
                this._update();
                return GLib.SOURCE_REMOVE;
            });
        });
        this._signals.push([Main.overview, hidden]);
        // Catch in-app theme changes even when focus and geometry stay fixed.
        this._timer = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 750, () => {
            this._update();
            return GLib.SOURCE_CONTINUE;
        });
        this._update();
    }

    _update() {
        let rgb = null;
        try {
            if (!Main.overview.visible && Main.panel.mapped) {
                const win = touchingWindow();
                if (win)
                    rgb = sample(win);
            }
        } catch (error) {
            if (!this._reported) {
                console.error(error);
                this._reported = true;
            }
        }
        this._apply(rgb);
    }

    _syncDocks(color) {
        const tint = color && this._settings.get_boolean('match-dock');
        // Ubuntu Dock rebuilds its actors when monitor or position settings change.
        for (const actor of Main.layoutManager.uiGroup.get_children()) {
            if (actor.name !== 'dashtodockContainer')
                continue;
            const background = actor.dash?._background;
            if (!background)
                continue;

            const saved = this._dockStyles.get(background);
            const current = background.get_style();
            const ours = saved && current === saved.applied;
            if (!tint) {
                if (ours)
                    background.set_style(saved.original);
                this._dockStyles.delete(background);
                continue;
            }
            if (ours && saved.color === color)
                continue;

            // Respect newer opacity or theme styles written by Ubuntu Dock.
            const original = ours ? saved.original : current;
            const prefix = original ? `${original.trimEnd().replace(/;$/, '')}; ` : '';
            const applied = `${prefix}background-color: ${color};`;
            background.set_style(applied);
            this._dockStyles.set(background, {original, applied, color});
        }
    }

    _apply(rgb) {
        const color = rgb ? `rgb(${rgb.join(',')})` : null;
        this._syncDocks(color);
        if (color === this._color && (!color || Main.panel.get_style()))
            return;
        this._color = color;
        Main.panel.remove_style_class_name('tint-dark');
        Main.panel.remove_style_class_name('tint-light');
        if (rgb) {
            Main.panel.add_style_class_name(foreground(rgb));
            const original = this._original ? `${this._original}; ` : '';
            Main.panel.set_style(`${original}background-color: ${color};`);
        } else {
            Main.panel.set_style(this._original);
        }
    }

    disable() {
        GLib.Source.remove(this._timer);
        if (this._afterOverview)
            GLib.Source.remove(this._afterOverview);
        for (const [object, id] of this._signals)
            object.disconnect(id);
        this._signals = null;
        this._apply(null);
        this._dockStyles = null;
        this._settings = null;
    }
}
