/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 isnuggs
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";

import { build } from "esbuild";

async function load(file) {
    const result = await build({ entryPoints: [fileURLToPath(new URL(file, import.meta.url))], bundle: true, write: false, format: "esm", platform: "node" });
    return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`);
}

const { emptyFolders, createFolder, renameFolder, removeFolder, moveFavorites, filterFavorites, folderFor, gifKey } = await load("./folderModel.ts");
const first = { url: "https://tenor.com/view/first", src: "https://media.tenor.com/first.gif" };
const second = { url: "https://tenor.com/view/second", src: "https://media.tenor.com/second.gif" };

await test("create, rename and remove folders without modifying favorites or prior state", () => {
    const created = createFolder(emptyFolders, "funny", " Funny ");
    assert.equal(created.folders[0].name, "Funny");
    assert.equal(emptyFolders.folders.length, 0);
    const renamed = renameFolder(created, "funny", "Reactions");
    assert.equal(renamed.folders[0].name, "Reactions");
    assert.equal(created.folders[0].name, "Funny");
    const populated = moveFavorites({ ...renamed, selected: "funny" }, [first.url], "funny");
    const removed = removeFolder(populated, "funny");
    assert.equal(removed.selected, "all");
    assert.deepEqual(filterFavorites([first, second], removed), [first, second]);
    assert.deepEqual(filterFavorites([first, second], { ...removed, selected: "unfiled" }), [first, second]);
});

await test("bulk moves maintain one folder per GIF, deduplicate selections and preserve ordering", () => {
    let state = createFolder(createFolder(emptyFolders, "funny", "Funny"), "reaction", "Reactions");
    state = moveFavorites(state, [first.url, first.url, second.url], "funny");
    assert.equal(state.folders[0].urls.length, 2);
    state = moveFavorites(state, [second.url], "reaction");
    assert.deepEqual(filterFavorites([first, second], { ...state, selected: "funny" }), [first]);
    assert.deepEqual(filterFavorites([first, second], { ...state, selected: "reaction" }), [second]);
    assert.deepEqual(filterFavorites([first, second], { ...state, selected: "unfiled" }), []);
    state = moveFavorites(state, [first.url], "unfiled");
    assert.deepEqual(filterFavorites([second, first], { ...state, selected: "unfiled" }), [first]);
    assert.equal(folderFor(state, second.url).name, "Reactions");
});

await test("folder membership survives refreshed Discord attachment links and serializing settings", () => {
    const old = "https://cdn.discordapp.com/attachments/123/456/cat.gif?ex=old&hm=old";
    const current = "https://media.discordapp.net/attachments/123/456/cat.gif?ex=new&hm=new&width=400";
    assert.equal(gifKey(old), gifKey(current));
    const state = JSON.parse(JSON.stringify(moveFavorites(createFolder(emptyFolders, "cats", "Cats"), [old], "cats")));
    assert.equal(folderFor(state, current).name, "Cats");
    assert.notEqual(gifKey(old), gifKey("https://cdn.discordapp.com/attachments/123/789/cat.gif"));
    assert.notEqual(gifKey(first.url), gifKey(second.url));
});

await test("rejects blank, overly long and duplicate names, unknown destinations and excessive folders", () => {
    const state = createFolder(emptyFolders, "funny", "Funny");
    assert.throws(() => createFolder(state, "blank", "   "), /between 1 and 40/);
    assert.throws(() => createFolder(state, "long", "x".repeat(41)), /between 1 and 40/);
    assert.throws(() => createFolder(state, "duplicate", "FUNNY"), /already exists/);
    assert.throws(() => moveFavorites(state, [first.url], "missing"), /no longer exists/);
    assert.deepEqual(filterFavorites([first], { ...state, selected: "missing" }), [first]);
    let full = state;
    for (let i = 1; i < 50; i++) full = createFolder(full, `folder-${i}`, `Folder ${i}`);
    assert.throws(() => createFolder(full, "extra", "Extra"), /up to 50/);
});

await test("independent account states do not share assignments", () => {
    const accountA = moveFavorites(createFolder(emptyFolders, "funny", "Funny"), [first.url], "funny");
    const accountB = createFolder(emptyFolders, "cats", "Cats");
    assert.equal(folderFor(accountA, first.url).name, "Funny");
    assert.equal(folderFor(accountB, first.url), undefined);
});

await test("favorite reader returns the complete collection in newest-first order", async () => {
    const gifs = { [second.url]: { src: second.src, order: 1 }, [first.url]: { src: first.src, order: 2 } };
    const result = await build({
        entryPoints: [fileURLToPath(new URL("./favorites.ts", import.meta.url))], bundle: true, write: false, format: "esm", platform: "node",
        plugins: [{ name: "favorite-reader-fixtures", setup(builder) {
            builder.onResolve({ filter: /^@webpack\/common$/ }, () => ({ path: "common", namespace: "fixture" }));
            builder.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({ contents:
                `export const UserSettingsActionCreators={FrecencyUserSettingsActionCreators:{getCurrentValue:()=>({favoriteGifs:{gifs:${JSON.stringify(gifs)}}})}};`
            }));
        } }]
    });
    const { readFavorites } = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`);
    const favorites = readFavorites();
    assert.equal(favorites.length, 2);
    assert.equal(favorites[0].url, first.url);
    assert.equal(favorites[1].url, second.url);
});

await test("classic Favorites picker receives folder filtering and controls", async () => {
    const { folderPatches } = await load("./folderPatches.ts");
    let source = "class Picker { renderHeaderContent(){return null} render(){return {children:[this.state.resultType===types.dD.FAVORITES&&this.props.favorites.length>0&&jsx(Other,{})]}} } function Wrapper(){return jsx(Picker,{favorites:gifs,favoriteCategories:categories})}";
    const patches = folderPatches.filter(patch => source.includes(patch.find));
    assert.equal(patches.length, 1, "The classic picker needs a matching patch group.");
    for (const replacement of patches[0].replacement) {
        const matcher = new RegExp(replacement.match.source.replaceAll("\\i", "(?:[A-Za-z_$][\\w$]*)"), "g");
        assert.equal([...source.matchAll(matcher)].length, 1);
        source = source.replace(matcher, replacement.replace.replaceAll("$self", "hooks"));
    }
    assert(source.includes("hooks.useFolderFavorites(gifs)"));
    assert(source.includes("hooks.renderLegacyFolderBar("));
    new Script(source);
});

if (process.argv[2]) {
    await test("all picker patches uniquely match captured Discord code and keep it syntactically valid", async () => {
        const { folderPatches } = await load("./folderPatches.ts");
        let source = await readFile(process.argv[2], "utf8");
        for (const patch of folderPatches) {
            assert(source.includes(patch.find));
            for (const replacement of patch.replacement) {
                const matcher = new RegExp(replacement.match.source.replaceAll("\\i", "(?:[A-Za-z_$][\\w$]*)"), "g");
                assert.equal([...source.matchAll(matcher)].length, 1, String(matcher));
                source = source.replace(matcher, replacement.replace.replaceAll("$self", "globalThis.__gifFolderTest"));
            }
        }
        new Script(source);
    });
}
