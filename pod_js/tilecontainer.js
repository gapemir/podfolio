namespace pod {
    class TileContainer extends gn.ui.tile.TileContainer {
        constructor() {
            const settings = gn.app.App.instance().settings;
            const sortOptions = gn.ui.tile.TileContainer.defaultSortOptions();
            const sortIdx = sortOptions[settings.get("sort")] ? settings.get("sort") : 0;
            super( { filter: true, sort: true, sortOptions: sortOptions, defaultSort: sortOptions[sortIdx].sort } )
            this.addClass('fileList');
            this.model = new gn.model.FilterSortTreeModel( new gn.model.TreeModel() );
            this.tileClass = pod.File;
            this.subItemContClass = pod.Folder;
            this.breadcrumb.topLevelName = this.tr("HOME");

            this._sortCombo.value = sortIdx;
            this._sortCombo.addEventListener("change", e => settings.set("sort", e.data), this);
            settings.watch("foldersFirst", value => { this.model.groupsFirst = value; }, this, true);

            this._addFirst();
            this._uploads = Promise.resolve();
            this.own(new pod.DropZone(this, (files, parent) => this._uploadFiles(files, parent)));
        }
        /** folder tile that contains the DOM element, null if there is none */
        folderAt(element) {
            for(const tile of this._items.values()) {
                if(tile instanceof pod.Folder && tile.element.contains(element)) {
                    return tile;
                }
            }
            return null;
        }

        _addFirst() {
            if(!this._firstItem) {
                this._firstItem = new gn.ui.basic.Widget(new gn.ui.layout.Column(), "div", "fileTile");
                let head = new gn.ui.basic.Widget(new gn.ui.layout.Row(),"div", "fileHead");
                head.add(new gn.ui.basic.Label(this.tr("ACTIONS")));
                this._firstItem.add(head);

                let cont = new gn.ui.container.Column("fileCont fileTileFirst");
                cont.add(this._actionButton("ADD_FILE", "fa-file-arrow-up", this._addFile));
                cont.add(this._actionButton("ADD_FOLDER", "fa-folder-plus", this._addFolder));
                cont.add(this._actionButton("ADD_NOTE", "fa-note-sticky", this._addNote));
                this._firstItem.add(cont);
            }
            this.add(this._firstItem);
        }
        _actionButton(text, icon, callback) {
            return new gn.ui.control.Button(this.tr(text), "actionButton", callback, this, new gn.ui.basic.Icon(16, icon, ["fa-solid"]));
        }
        _itemCreated(item){
            super._itemCreated(item);
            item.addEventListener("changeData", function(event) {
                this.model.changeData(event.data.index, event.data.key, event.data.value);
            }, this);
            item.addEventListener("removeData", function(event) {
                this.model.removeData(event.data);
            }, this);
        }
        _groupCreated(group){
            super._groupCreated(group);
            group.addEventListener("changeData", function(event) {
                this.model.changeData(event.data.index, event.data.key, event.data.value);
            }, this);
            group.addEventListener("removeData", function(event) {
                this.model.removeData(event.data);
            }, this);
        }
        async _addFile() {
            const B = gn.ui.popup.Button;
            let cont = new gn.ui.container.Column("uploadDialog", 8);
            let fileInput = new gn.ui.input.File();
            cont.add(fileInput);
            let error = new gn.ui.basic.Label(this.tr("NO_FILE_SELECTED"), "gn-form-error");
            error.exclude();
            cont.add(error);
            cont.add(new gn.ui.basic.Label(this.tr("RENAME_FILE_OPTIONAL")));
            let nameInput = new gn.ui.input.Line("", this.tr("FILE_WITHOUT_EXTENSION"));
            cont.add(nameInput);
            fileInput.addEventListener("change", () => error.exclude(), this);

            let dlg = new gn.ui.popup.Dialog(this.tr("UPLOAD_A_FILE"), cont, B.CANCEL | B.CLOSE);
            dlg.addButton("upload", this.tr("UPLOAD"), true);
            let file = null;
            let name = "";
            dlg.validator = () => {
                file = fileInput.files[0] || null;
                name = nameInput.value.trim();
                if(!file) {
                    error.show();
                }
                return file !== null;
            };
            if(await dlg.exec() == gn.ui.popup.Dialog.DialogCode.Accepted) {
                if(name) {
                    // backend stores the name of the sent file, so the file itself has to be renamed
                    const ext = /\.[^/.]+$/.exec(file.name);
                    file = new window.File([file], name + (ext ? ext[0] : ""), { type: file.type, lastModified: file.lastModified });
                }
                this._uploadFiles([file], this._currentGroup);
            }
        }
        /** uploads are sent one after another, also if more are added in the meantime */
        async _uploadFiles(files, parent) {
            const results = await Promise.all(files.map(file => {
                const upload = this._uploads.then(() => this._uploadFile(file, parent)).catch(e => {
                    console.error(e);
                    return false;
                });
                this._uploads = upload;
                return upload;
            }));
            const ok = results.filter(result => result).length;
            if(ok) {
                gn.ui.popup.Toast.success(ok == 1 ? this.tr("FILE_SUCCESSFULLY_UPLOADED") : this.tr("%1_FILES_UPLOADED", ok).args(ok));
            }
            if(ok < files.length) {
                const failed = files.filter((file, i) => !results[i]).map(file => file.name).join(", ");
                gn.ui.popup.Toast.error(this.tr("UPLOAD_FAILED") + ": " + failed);
            }
        }
        /** resolves to true if the file was uploaded */
        _uploadFile(file, parent) {
            if(file.size > gn.helper.FormDataFileUpload.maxFileSize) {
                file = this._withFreeName(file);
            }
            const app = gn.app.App.instance();
            const helper = new gn.helper.FormDataFileUpload();
            const done = new Promise((resolve, reject) => {
                helper.addEventListener("send", e => this._sendUpload(helper, e.data, resolve).catch(reject), this);
            });
            helper.addField("userid", app.userId);
            helper.addField("token", app.token);
            helper.addField("parent", parent);
            helper.addFile(file);
            if(helper.allChunks) {
                app.header.progress.end = helper.allChunks;
            }
            return done;
        }
        /**
         * Backend finds the parts of a big (chunked) file by its name, so a name that is already used
         * would mix two files together. Adds " (2)", " (3)"... if needed.
         */
        _withFreeName(file) {
            this._chunkedNames = this._chunkedNames || new Set();
            const source = this.model.sourceModel;
            const used = new Set(this._chunkedNames);
            source.descendants(null).forEach(id => used.add(source.data(id, gn.model.Model.DataType.all).name));
            const [, base, ext] = /^(.*?)(\.[^.]*)?$/.exec(file.name);
            let name = file.name;
            for(let i = 2; used.has(name); i++) {
                name = base + " (" + i + ")" + (ext || "");
            }
            this._chunkedNames.add(name);
            return name === file.name ? file : new window.File([file], name, { type: file.type, lastModified: file.lastModified });
        }
        /** with display_errors on, php may print warnings in front of the JSON */
        _parseResponse(text) {
            return JSON.parse(text.slice(text.lastIndexOf("\n{") + 1));
        }
        async _sendUpload(helper, formData, resolve) {
            const progress = gn.app.App.instance().header.progress;
            let data = null;
            try {
                let response = await fetch("./php/file/upload.php", { method: "POST", body: formData });
                data = this._parseResponse(await response.text());
            } catch(e) {
                console.error(e);
            }
            if(data && data.status === 1 && !data.file && !helper.done) {
                progress.value = helper.currentIdx;
                helper.sendChunk();
                return;
            }
            progress.value = 0;
            progress.end = 100;
            helper.dispose();
            const ok = !!(data && data.status === 1 && data.file);
            if(ok) {
                this._insertNew(data.file, gn.model.Model.Type.item);
            }
            resolve(ok);
        }
        async _addFolder() {
            const name = await gn.ui.popup.Dialog.prompt(this.tr("NEW_FOLDER"), null, "", this.tr("NAME_OF_NEW_FOLDER"),
                value => value.trim() !== "" || this.tr("FOLDER_NAME_EMPTY"));
            if(name !== null) {
                this._create("folder", gn.model.Model.Type.group, { name: name.trim() });
            }
        }
        _addNote() {
            this._create("note", gn.model.Model.Type.item);
        }
        /** type is "folder" or "note", same as folder in ./php/ and key in its response */
        async _create(type, modelType, params = {}) {
            const app = gn.app.App.instance();
            let resp = null;
            try {
                resp = await gn.io.Request.post("./php/" + type + "/create.php", {
                    token: app.token,
                    userid: app.userId,
                    parent: this._currentGroup,
                    ...params
                });
            } catch(e) {
                console.error(e);
            }
            if(resp && resp.status == 1) {
                this._insertNew(resp[type], modelType);
            } else {
                gn.ui.popup.Toast.error(this.tr("CREATE_FAILED"));
            }
        }
        _insertNew(item, type) {
            item.type = type;
            item.display = item.name;
            this.model.insertRow(item, null, item.parent);
        }
    }
}
