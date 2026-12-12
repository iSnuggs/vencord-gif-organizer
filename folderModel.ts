/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 isnuggs
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export interface GifFolder {
    id: string;
    name: string;
    urls: string[];
}

export interface FolderState {
    folders: GifFolder[];
    selected: string;
}

export const emptyFolders: FolderState = { folders: [], selected: "all" };

export function gifKey(url: string) {
    try {
        const parsed = new URL(url.startsWith("//") ? `https:${url}` : url);
        if (["cdn.discordapp.com", "media.discordapp.net"].includes(parsed.hostname) && parsed.pathname.startsWith("/attachments/"))
            return `discord-attachment:${parsed.pathname}`;
        return parsed.href;
    } catch {
        return url;
    }
}

export function folderFor(state: FolderState, url: string) {
    const key = gifKey(url);
    return state.folders.find(folder => folder.urls.includes(key));
}

export function filterFavorites<T extends { url: string; }>(favorites: T[], state: FolderState) {
    if (state.selected === "all") return favorites;
    if (state.selected === "unfiled") return favorites.filter(gif => !folderFor(state, gif.url));
    const folder = state.folders.find(folder => folder.id === state.selected);
    if (!folder) return favorites;
    const urls = new Set(folder.urls);
    return favorites.filter(gif => urls.has(gifKey(gif.url)));
}

function validateName(state: FolderState, value: string, currentId?: string) {
    const name = value.trim();
    if (!name || name.length > 40) throw new Error("Use a folder name between 1 and 40 characters.");
    if (state.folders.some(folder => folder.id !== currentId && folder.name.toLocaleLowerCase() === name.toLocaleLowerCase()))
        throw new Error("A folder with that name already exists.");
    return name;
}

export function createFolder(state: FolderState, id: string, value: string): FolderState {
    if (state.folders.length >= 50) throw new Error("You can create up to 50 GIF folders.");
    const name = validateName(state, value);
    return { ...state, folders: [...state.folders, { id, name, urls: [] }] };
}

export function renameFolder(state: FolderState, id: string, value: string): FolderState {
    const name = validateName(state, value, id);
    return { ...state, folders: state.folders.map(folder => folder.id === id ? { ...folder, name } : folder) };
}

export function removeFolder(state: FolderState, id: string): FolderState {
    return { selected: state.selected === id ? "all" : state.selected, folders: state.folders.filter(folder => folder.id !== id) };
}

export function moveFavorites(state: FolderState, urls: string[], folderId: string): FolderState {
    if (folderId !== "unfiled" && !state.folders.some(folder => folder.id === folderId))
        throw new Error("That folder no longer exists.");
    const keys = new Set(urls.map(gifKey));
    return { ...state, folders: state.folders.map(folder => ({
        ...folder,
        urls: [...folder.urls.filter(url => !keys.has(url)), ...(folder.id === folderId ? keys : [])]
    })) };
}
