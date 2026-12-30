import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class PanelTintPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const page = new Adw.PreferencesPage();
        const group = new Adw.PreferencesGroup({title: 'Ubuntu Dock'});
        const matchDock = new Adw.SwitchRow({
            title: 'Match dock to panel color',
            subtitle: 'Use the same window color on the dock and top bar.',
        });
        window.add(page);
        page.add(group);
        group.add(matchDock);
        this.getSettings().bind('match-dock', matchDock, 'active', Gio.SettingsBindFlags.DEFAULT);
    }
}
