import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class OverviewInkPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const page = new Adw.PreferencesPage();
        const group = new Adw.PreferencesGroup({title: 'Overview background'});
        const dots = new Adw.SwitchRow({
            title: 'Fine dots',
            subtitle: 'Turn off for a solid #131313 background.',
        });
        window.add(page);
        page.add(group);
        group.add(dots);
        this.getSettings().bind('show-dots', dots, 'active', Gio.SettingsBindFlags.DEFAULT);
    }
}
