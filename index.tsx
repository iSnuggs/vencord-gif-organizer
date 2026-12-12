/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 isnuggs
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import ErrorBoundary from "@components/ErrorBoundary";
import { Text } from "@components/Text";
import definePlugin from "@utils/types";

import { folderPatches } from "./folderPatches";
import { filterFolderSections, FolderToolbar, openFolderManager, useFolderFavorites } from "./folders";
import { settings } from "./settings";

const OrganizerSettings = ErrorBoundary.wrap(() => <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <Text>Create folders such as Funny or Reactions, then select them from the GIF folder menu in Discord's GIF picker. All favorites always shows your complete collection.</Text>
    <Button variant="secondary" onClick={openFolderManager}>Organize favorite GIFs</Button>
    <Text>Folder assignments are saved in Vencord settings separately for each account. Your Discord stars stay unchanged.</Text>
</div>, { noop: false });

export default definePlugin({
    name: "GifOrganizer",
    description: "Organize your favorite GIFs into named folders in Discord's GIF picker.",
    authors: [{ name: "isnuggs", id: 1483261914392825958n }],
    settings,
    settingsAboutComponent: OrganizerSettings,
    patches: folderPatches,
    useFolderFavorites,
    filterFolderSections,
    renderFolderBar: (view: string, count: number) => view === "front" ? <FolderToolbar empty={count === 0} /> : null,
    renderLegacyFolderBar: (isFavorites: boolean, count: number) => isFavorites ? <FolderToolbar empty={count === 0} /> : null
});
