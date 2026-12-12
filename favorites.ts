/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 isnuggs
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { UserSettingsActionCreators } from "@webpack/common";

import { Favorite } from "./types";

export function readFavorites(): Favorite[] {
    const data = UserSettingsActionCreators.FrecencyUserSettingsActionCreators.getCurrentValue();
    const gifs = data?.favoriteGifs?.gifs as Record<string, Omit<Favorite, "url">> | undefined;
    if (!gifs || typeof gifs !== "object")
        throw new Error("Open the GIF picker to load your favorites, then try again.");
    return Object.entries(gifs).map(([url, gif]) => ({
        url, src: gif.src || "", width: gif.width, height: gif.height,
        format: gif.format, order: gif.order
    })).sort((a, b) => (b.order ?? 0) - (a.order ?? 0));
}
