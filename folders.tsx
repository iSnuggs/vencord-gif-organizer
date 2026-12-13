/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 isnuggs
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./folders.css";

import { Button } from "@components/Button";
import { ConfirmModal } from "@components/ConfirmModal";
import ErrorBoundary from "@components/ErrorBoundary";
import { Text } from "@components/Text";
import { Modal, openModal, useEffect, UserStore,useState, useStateFromStores } from "@webpack/common";

import { readFavorites } from "./favorites";
import { createFolder, emptyFolders, filterFavorites, folderFor, FolderState, moveFavorites, removeFolder, renameFolder } from "./folderModel";
import { settings } from "./settings";
import { Favorite } from "./types";

function useFolderState() {
    const { folderAccounts } = settings.use(["folderAccounts"]);
    const accountId = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
    const state = accountId && folderAccounts?.[accountId] || emptyFolders;
    function save(next: FolderState) {
        if (!accountId || UserStore.getCurrentUser()?.id !== accountId) throw new Error("Please reopen the organizer after switching accounts.");
        // Nested settings proxies cannot cross Discord's native settings bridge and interrupt change notifications.
        settings.store.folderAccounts = JSON.parse(JSON.stringify({ ...settings.store.folderAccounts, [accountId]: next }));
    }
    return { accountId, state, save };
}

export function useFolderFavorites<T extends { url: string; }>(favorites: T[]): T[] {
    try {
        const { state } = useFolderState();
        return filterFavorites(favorites, state);
    } catch {
        return favorites;
    }
}

export function filterFolderSections<T extends { id: string; }>(sections: T[]) {
    try {
        const accountId = UserStore.getCurrentUser()?.id;
        const selected = accountId && settings.store.folderAccounts?.[accountId]?.selected;
        return selected && selected !== "all" ? sections.filter(section => section.id === "gif-favorites") : sections;
    } catch {
        return sections;
    }
}

const FolderOptions = ({ state, includeAll = true }: { state: FolderState; includeAll?: boolean; }) => <>
    {includeAll && <option value="all">All favorites</option>}
    <option value="unfiled">Unfiled</option>
    {state.folders.map(folder => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
</>;

export const FolderToolbar = ErrorBoundary.wrap(({ empty = false }: { empty?: boolean; }) => {
    const { state, save } = useFolderState();
    return <div className="gifo-folder-toolbar" role="group" aria-label="Favorite GIF folders">
        <label className="gifo-folder-label">GIF folder
            <select aria-label="GIF folder" value={state.selected} onChange={event => save({ ...state, selected: event.target.value })}>
                <FolderOptions state={state} />
            </select>
        </label>
        <Button size="small" variant="secondary" onClick={openFolderManager}>Organize GIFs</Button>
        {empty && state.selected !== "all" && <Text size="sm">This folder is empty. Use Organize GIFs to add some.</Text>}
    </div>;
}, { noop: false });

const GifPreview = ErrorBoundary.wrap(({ gif, number }: { gif: Favorite; number: number; }) => {
    const [failed, setFailed] = useState(false);
    if (failed) return <Text size="sm">Preview unavailable</Text>;
    return gif.format === 2
        ? <video src={gif.src} muted controls playsInline preload="none" aria-label={`Preview GIF ${number}`} onError={() => setFailed(true)} />
        : <img src={gif.src} alt={`Favorite GIF ${number}`} loading="lazy" onError={() => setFailed(true)} />;
}, { noop: true });

const FolderManager = ErrorBoundary.wrap(() => {
    const { accountId, state, save } = useFolderState();
    const [favorites, setFavorites] = useState<Favorite[]>([]);
    const [selected, setSelected] = useState<string[]>([]);
    const [name, setName] = useState("");
    const [destination, setDestination] = useState("unfiled");
    const [error, setError] = useState("");
    useEffect(() => {
        const refresh = () => {
            try { setFavorites(readFavorites()); }
            catch { setError("Open Discord's GIF picker to load your favorites, then reopen this window."); }
        };
        setSelected([]);
        refresh();
        const timer = setInterval(refresh, 2000);
        return () => clearInterval(timer);
    }, [accountId]);
    useEffect(() => {
        if (destination !== "unfiled" && !state.folders.some(folder => folder.id === destination)) setDestination("unfiled");
    }, [state.folders, destination]);

    function edit(action: () => void) {
        try { action(); setError(""); }
        catch (error) { setError(error instanceof Error ? error.message : "Could not update folders."); }
    }

    const visible = filterFavorites(favorites, state);
    const activeFolder = state.folders.find(folder => folder.id === state.selected);
    return <div className="gifo-folder-manager">
        <Text>Folders organize your existing stars. Moving GIFs here does not send them or change your Discord favorites. Folder names and assignments are saved in Vencord settings for this account.</Text>
        <div className="gifo-folder-controls">
            <label className="gifo-folder-label">Browse folder
                <select aria-label="Browse GIF folder" value={state.selected} onChange={event => edit(() => {
                    save({ ...state, selected: event.target.value });
                    setSelected([]);
                    setName("");
                })}><FolderOptions state={state} /></select>
            </label>
            <label className="gifo-folder-label">Folder name
                <input aria-label="Folder name" placeholder={activeFolder?.name ?? "e.g. Funny"} maxLength={40} value={name} onChange={event => setName(event.target.value)} />
            </label>
            <Button size="small" disabled={!name.trim() || !accountId} onClick={() => edit(() => {
                const id = crypto.randomUUID();
                save(createFolder(state, id, name));
                setDestination(id);
                setName("");
            })}>Create folder</Button>
            {activeFolder && <Button size="small" variant="secondary" disabled={!name.trim()} onClick={() => edit(() => {
                save(renameFolder(state, activeFolder.id, name));
                setName("");
            })}>Rename folder</Button>}
            {activeFolder && <Button size="small" variant="dangerSecondary" onClick={() => openModal(props => <ConfirmModal {...props}
                title={`Remove “${activeFolder.name}”?`}
                confirmText="Remove folder"
                onConfirm={() => save(removeFolder(settings.store.folderAccounts?.[accountId!] ?? emptyFolders, activeFolder.id))}
            ><Text>The GIFs will stay starred and appear in Unfiled.</Text></ConfirmModal>)}>Remove folder</Button>}
        </div>
        <div className="gifo-folder-controls">
            <Text size="sm">{visible.length} GIFs · {selected.length} selected</Text>
            <Button size="small" variant="secondary" disabled={!visible.length} onClick={() => setSelected(visible.map(gif => gif.url))}>Select all shown</Button>
            <Button size="small" variant="secondary" disabled={!selected.length} onClick={() => setSelected([])}>Clear selection</Button>
            <label className="gifo-folder-label">Move to
                <select aria-label="Move selected GIFs to folder" value={destination} onChange={event => setDestination(event.target.value)}>
                    <FolderOptions state={state} includeAll={false} />
                </select>
            </label>
            <Button size="small" disabled={!selected.length} onClick={() => edit(() => {
                save(moveFavorites(state, selected, destination));
                setSelected([]);
            })}>Move selected GIFs</Button>
        </div>
        {error && <Text role="alert">{error}</Text>}
        {!visible.length && <Text>This folder has no loaded favorites. Choose All favorites to organize your collection.</Text>}
        <div className="gifo-folder-grid">
            {visible.map((gif, index) => <div className="gifo-folder-card" key={gif.url}>
                <GifPreview gif={gif} number={index + 1} />
                <label>
                    <input type="checkbox" aria-label={`Select GIF ${index + 1}`} checked={selected.includes(gif.url)} onChange={event => {
                        setSelected(event.target.checked ? [...selected, gif.url] : selected.filter(url => url !== gif.url));
                    }} />
                    GIF {index + 1} · {folderFor(state, gif.url)?.name ?? "Unfiled"}
                </label>
            </div>)}
        </div>
    </div>;
}, { noop: false });

export function openFolderManager() {
    openModal(props => <Modal {...props} title="Organize favorite GIFs" size="lg"><FolderManager /></Modal>);
}
