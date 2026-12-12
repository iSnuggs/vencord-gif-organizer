/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 isnuggs
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";

import { FolderState } from "./folderModel";

export const settings = definePluginSettings({}).withPrivateSettings<{ folderAccounts?: Record<string, FolderState>; }>();
