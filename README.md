# GifOrganizer

A [Vencord](https://github.com/Vendicated/Vencord) userplugin by **isnuggs** for organizing favorite GIFs into folders such as **Funny**, **Reactions**, or **Cats**.

- Select a folder directly in Discord's GIF picker.
- Create, rename and remove folders.
- Move several GIFs at once with checkboxes and bulk selection.
- Browse **All favorites**, **Unfiled**, or a named folder.
- Keep separate folder assignments for each Discord account.

GifOrganizer is independent of [FavoriteGifBackup](https://github.com/iSnuggs/vencord-favorite-gif-backup). You can install either plugin or both. GifOrganizer does not download media, send messages or change your Discord stars.

## Install

Custom plugins require a Vencord build from source. You cannot install this by dropping a file into the standard Vencord build. Install [Git](https://git-scm.com/downloads), [Node.js 22 or newer](https://nodejs.org/) and [pnpm](https://pnpm.io/installation), then follow Vencord's [source installation guide](https://docs.vencord.dev/installing/) and [custom plugin guide](https://docs.vencord.dev/installing/custom-plugins/) if you need the full setup.

From an existing Vencord source folder:

```sh
git clone https://github.com/iSnuggs/vencord-gif-organizer.git src/userplugins/gifOrganizer
pnpm build --dev
```

For a new source installation:

```sh
git clone https://github.com/Vendicated/Vencord.git
cd Vencord
git clone https://github.com/iSnuggs/vencord-gif-organizer.git src/userplugins/gifOrganizer
pnpm install --frozen-lockfile
pnpm build --dev
```

Fully quit Discord, then run `pnpm inject` and select your Discord installation. Reopen Discord and enable **GifOrganizer** under **User Settings → Vencord → Plugins**. If you already use a custom Vencord build, you only need to rebuild and restart; reinjection is not normally needed.

The plugin uses Vencord's renderer APIs and has no native helper or backup-plugin dependency. Desktop and browser builds compile, but live picker integration still needs verification after installation. The organizer itself has been checked in a Brave preview using sample favorites. Other clients/platforms have not been verified.

## Use

1. Open Discord's GIF picker to load your favorite GIFs.
2. Open **Favorites** in the classic picker, or stay on the front page in Discord's newer picker, then click **Organize GIFs**. You can also open **Organize favorite GIFs** from GifOrganizer's plugin settings.
3. Enter a folder name and click **Create folder**. The new folder becomes the destination for moves while you continue browsing your collection.
4. Check the GIFs you want, choose a destination under **Move to**, then click **Move selected GIFs**. **Select all shown** selects the current folder's visible collection.
5. Close the organizer and choose the folder from **GIF folder** in the picker. Picking a GIF continues to use Discord's normal behavior.

A GIF belongs to one folder at a time. Moving it to **Unfiled** removes its folder assignment. Removing a folder asks for confirmation and leaves the GIFs starred in Unfiled. Select a folder, enter a new name and click **Rename folder** to rename it.

Folder names and memberships are saved in Vencord settings separately for each account. Back up your Vencord settings to preserve them. These custom folders are not written to Discord's account settings, so unmodified Discord clients do not show them. Refreshed Discord attachment links retain their assignments. Up to 50 folders are supported, with names up to 40 characters.

Discord updates can change the picker code. If the selector stops appearing, you can still use the organizer through GifOrganizer's plugin settings. Searching for new GIFs continues to use Discord's native search.

## Update

From the Vencord source folder:

```sh
git -C src/userplugins/gifOrganizer pull --ff-only
pnpm build --dev
```

Fully quit and reopen Discord afterward. Vencord's updater does not pull this separate plugin repository.

## Checks

From the Vencord source folder:

```sh
pnpm test:ts
pnpm build --dev
node src/userplugins/gifOrganizer/folders.test.mjs
```

Tests cover folder creation, renaming, removal, bulk moves, Unfiled filtering, refreshed attachment links, persisted state, account separation and reading favorite data. A regression check exercises the actual toolbar handler with Vencord's settings store and a simulated native save bridge, checking that repeated folder switches save cloneable data and notify the picker immediately. Passing a captured Discord JavaScript bundle path as a final argument also checks that picker patches match uniquely and preserve syntax. These checks do not establish live Discord behavior.

## License and development

[GPL-3.0-or-later](LICENSE). This is an independent userplugin, not an official Vencord plugin.

Developed with OpenAI Codex assistance; the commit history records that assistance. The repository contains source and tests, not user favorites or Discord credentials.
