namespace pod {
    class App extends gn.app.App {
        constructor() {
            super();
            this._state = pod.App.appState.UNDEFINED;
        }
        main() {
            super.main();
            this._settings = new gn.data.Store(
                { locale: "en", tileSize: "medium", foldersFirst: true, sort: 0 },
                { persist: "podfolio.settings", saveDelay: 0 }
            );
            gn.locale.LocaleManager.instance().fallbackLocale = "en";
            this._settings.watch("locale", value => {
                gn.locale.LocaleManager.instance().locale = value;
            }, this, true);
            this._settings.watch("tileSize", value => {
                document.documentElement.setAttribute("data-tile-size", value);
            }, this, true);
            this.header = new pod.Header();
        }
        get settings() {
            return this._settings;
        }
        openSettings() {
            if(!this._settingsWindow) {
                this._settingsWindow = new pod.SettingsWindow();
            }
            this._settingsWindow.show();
        }
        get userId() {
            let userId = gn.io.Cookie.get().podfolioUserid;
            if( gn.lang.Var.isNull(userId) ){
                userId = new URL(window.location.href).searchParams.get("user");
            }
            return userId; 
        }
        get token() {
            let token = gn.io.Cookie.get().podfolioToken;
            return token 
        }
        get state() {
            return this._state;
        }
        set state(value) {
            this._state = value;
        }
        downloadFile(href, name = "download") {
            const link = document.createElement('a');
            link.href = href;
            link.download = name;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
        logout() {
            gn.io.Cookie.del("podfolioToken");
            gn.io.Cookie.del("podfolioUserid");
            window.location.reload();
        }
        getLocalePath() {
            let paths = super.getLocalePath();
            paths.push("./translations/");
            return paths;
        }
    }
    App.appState = gn.lang.Enum({
        UNDEFINED: 0,
        LOGGEDIN: 1,
        PUBLIC: 2,
    });
}