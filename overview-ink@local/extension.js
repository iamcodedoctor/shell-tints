import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

export default class OverviewInk extends Extension {
    enable() {
        const group = Main.layoutManager.overviewGroup;
        group.add_style_class_name('overview-ink');
        this._settings = this.getSettings();
        const update = () => {
            if (this._settings.get_boolean('show-dots'))
                group.add_style_class_name('ink-dots');
            else
                group.remove_style_class_name('ink-dots');
        };
        this._changed = this._settings.connect('changed::show-dots', update);
        update();
    }

    disable() {
        this._settings.disconnect(this._changed);
        this._settings = null;
        const group = Main.layoutManager.overviewGroup;
        group.remove_style_class_name('ink-dots');
        group.remove_style_class_name('overview-ink');
    }
}
