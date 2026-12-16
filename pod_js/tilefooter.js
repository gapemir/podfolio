namespace pod {
    /** Bottom row of a tile: size on the left, modified date on the right, exact values on hover. */
    class TileFooter extends gn.ui.container.Row {
        constructor() {
            super("fileFoot");
            this._info = {};
            this._left = new gn.ui.basic.Label("");
            this.add(this._left);
            this._right = new gn.ui.basic.Label("");
            this.add(this._right);
            gn.locale.LocaleManager.instance().addEventListener("changeLocale", this._update, this);
        }
        /** size in bytes, modifiedAt in unix seconds, items = number of items (folders only) */
        set info(value) {
            this._info = value;
            this._update();
        }
        _update() {
            const { size, modifiedAt, items } = this._info;
            const locale = gn.locale.LocaleManager.instance();
            const hasSize = !gn.lang.Var.isNull(size);
            const left = [];
            const tooltip = [];
            if(!gn.lang.Var.isNull(items)) {
                left.push(String(this.tr("%1_ITEMS", items).args(items)));
            }
            if(hasSize) {
                left.push(gn.lang.String.formatBytes(size));
                tooltip.push(this.tr("SIZE") + ": " + locale.formatNumber(size) + " B");
            }
            this._left.text = left.join(" · ");
            this._right.text = "";
            if(modifiedAt) {
                const date = new Date(modifiedAt * 1000);
                this._right.text = locale.formatDate(date);
                tooltip.push(this.tr("MODIFIED") + ": " + locale.formatDate(date, { dateStyle: "medium", timeStyle: "short" }));
            }
            this.tooltip = tooltip.length ? tooltip.join("\n") : null;
        }
    }
}
