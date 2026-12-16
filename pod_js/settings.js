namespace pod {
    /**
     * Floating settings window. Every change is applied right away.
     * Values are kept in pod.App.settings (localStorage), theme is kept by gn itself.
     */
    class SettingsWindow extends gn.ui.window.FloatingWindow {
        constructor() {
            super(gn.core.Object.tr("SETTINGS"), { width: 400, height: 270, maximizable: false, resizable: false });
            this.closeOnEscape = true;
            const app = gn.app.App.instance();
            const settings = app.settings;

            this._rows = new gn.ui.container.Column("settings");
            this.add(this._rows);

            let theme = this._combo([
                { value: "auto", label: this.tr("THEME_AUTO") },
                { value: "light", label: this.tr("THEME_LIGHT") },
                { value: "dark", label: this.tr("THEME_DARK") },
            ]);
            theme.value = app.theme;
            theme.addEventListener("change", () => { app.theme = theme.value; }, this);
            this._addRow("THEME", theme);

            let language = this._combo([
                { value: "en", label: "English" },
                { value: "sl", label: "Slovenščina" },
            ]);
            settings.bind(language, "locale");
            this._addRow("LANGUAGE", language);

            let tileSize = this._combo([
                { value: "small", label: this.tr("SIZE_SMALL") },
                { value: "medium", label: this.tr("SIZE_MEDIUM") },
                { value: "large", label: this.tr("SIZE_LARGE") },
            ]);
            settings.bind(tileSize, "tileSize");
            this._addRow("TILE_SIZE", tileSize);

            let foldersFirst = new gn.ui.input.Switch(settings.get("foldersFirst"));
            settings.bind(foldersFirst, "foldersFirst");
            this._addRow("FOLDERS_FIRST", foldersFirst);
        }
        _combo(options) {
            let combo = new gn.ui.input.ComboBox("", true);
            combo.options = options;
            return combo;
        }
        _addRow(label, widget) {
            let row = new gn.ui.container.Row("settings-row");
            row.add(new gn.ui.basic.Label(this.tr(label)));
            row.add(widget);
            this._rows.add(row);
        }
    }
}
