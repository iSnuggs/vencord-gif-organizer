/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 isnuggs
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Patch } from "@utils/types";

export const folderPatches: Omit<Patch, "plugin">[] = [{
    find: "data-gif-category-strip",
    group: true,
    replacement: [{
        // Subscribe the functional picker wrapper to folder changes before rendering its class component.
        match: /(favorites:)(\i)(,searchBarRef:)/,
        replace: "$1$self.useFolderFavorites($2)$3"
    }, {
        match: /children:\[this\.renderHeader\(\),/,
        replace: "$&$self.renderFolderBar(this.state.view.kind,this.props.favorites.length),"
    }, {
        // A chosen folder shows its favorites section without unrelated trending results.
        match: /(?<=isLoading:"loading"===\i\.status}\),)(\i)(?=},\[)/,
        replace: "$self.filterFolderSections($1)"
    }]
}];
