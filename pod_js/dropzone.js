namespace pod {
    /**
     * Makes the whole page accept files dropped from outside of the browser.
     * A drop on a folder tile goes into that folder, anywhere else into the opened one.
     */
    class DropZone extends gn.core.Object {
        /** callback(files, parent) */
        constructor(tiles, callback) {
            super();
            this._tiles = tiles;
            this._callback = callback;
            this._highlighted = null;
            this._hint = new gn.ui.basic.Label("", "dropHint");
            this._listeners = {
                dragenter: e => this._onDrag(e),
                dragover: e => this._onDrag(e),
                dragleave: e => {
                    if(!e.relatedTarget) { // left the browser window
                        this._clear();
                    }
                },
                drop: e => this._onDrop(e),
            };
            for(const [type, listener] of globalThis.Object.entries(this._listeners)) {
                window.addEventListener(type, listener);
            }
        }
        _destructor() {
            for(const [type, listener] of globalThis.Object.entries(this._listeners)) {
                window.removeEventListener(type, listener);
            }
            this._clear();
            this._hint.dispose();
        }
        /** false for dragged text, and while a dialog is open (it can have its own drop area) */
        _accepts(e) {
            if(!e.dataTransfer || !e.dataTransfer.types.includes("Files")) {
                return false;
            }
            if(gn.ui.popup.PopupManager.instance().openPopups.some(popup => popup.modal)) {
                if(!e.defaultPrevented) {
                    e.preventDefault(); // browser would open the file instead of the app
                    e.dataTransfer.dropEffect = "none";
                }
                this._clear();
                return false;
            }
            return true;
        }
        _onDrag(e) {
            if(!this._accepts(e)) {
                return;
            }
            e.preventDefault();
            e.dataTransfer.dropEffect = "copy";
            const folder = this._tiles.folderAt(e.target);
            this._highlight(folder || this._tiles);
            const id = folder ? folder.data.storeid : this._tiles.currentGroup;
            const name = id === null ? this.tr("HOME") : this._tiles.model.sourceModel.data(id, gn.model.Model.DataType.all).name;
            this._hint.text = this.tr("DROP_TO_UPLOAD_TO_%1").args(name);
            if(!this._hint.element.isConnected) {
                document.body.appendChild(this._hint.element);
            }
        }
        _onDrop(e) {
            if(!this._accepts(e)) {
                return;
            }
            e.preventDefault();
            this._clear();
            const folder = this._tiles.folderAt(e.target);
            const files = [];
            let skipped = false;
            for(const item of e.dataTransfer.items) {
                if(item.kind !== "file") {
                    continue;
                }
                const entry = item.webkitGetAsEntry && item.webkitGetAsEntry();
                if(entry && entry.isDirectory) {
                    skipped = true;
                } else {
                    files.push(item.getAsFile());
                }
            }
            if(skipped) {
                gn.ui.popup.Toast.warning(this.tr("FOLDERS_CANNOT_BE_UPLOADED"));
            }
            if(files.length) {
                this._callback(files, folder ? folder.data.storeid : this._tiles.currentGroup);
            }
        }
        _highlight(widget) {
            if(this._highlighted === widget) {
                return;
            }
            if(this._highlighted && !this._highlighted.disposed) {
                this._highlighted.removeClass("dropTarget");
            }
            this._highlighted = widget;
            if(widget) {
                widget.addClass("dropTarget");
            }
        }
        _clear() {
            this._highlight(null);
            this._hint.element.remove();
        }
    }
}
