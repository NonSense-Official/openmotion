import {
  registerRuntimeExports as publishProjectTools,
  defineRuntimeProperty as defineSharedProperty,
} from '../state/runtime-shared.js';
import { initRuntimeProjectStore } from './runtime-project-store.js';
import { initRuntimeProjectCreate } from './runtime-project-create.js';
import { initRuntimeProjectSerialize } from './runtime-project-serialize.js';
import { initRuntimeProjectOpen } from './runtime-project-open.js';
import { initRuntimeProjectSettings } from './runtime-project-settings.js';

export function initRuntimeProject() {
  const ctx = {
    currentProjectId: null,
    uploadedFiles: [],
  };

  Object.assign(ctx, initRuntimeProjectStore(ctx));
  Object.assign(ctx, initRuntimeProjectCreate(ctx));
  Object.assign(ctx, initRuntimeProjectSerialize(ctx));
  Object.assign(ctx, initRuntimeProjectOpen(ctx));
  Object.assign(ctx, initRuntimeProjectSettings(ctx));

  defineSharedProperty(
    'currentProjectId',
    () => ctx.currentProjectId,
    (value) => {
      ctx.currentProjectId = value;
    },
  );
  publishProjectTools({
    blankProjectDocument: ctx.blankProjectDocument,
    showLandingScreen: ctx.showLandingScreen,
    uploadedFiles: ctx.uploadedFiles,
    makeProjectId: ctx.makeProjectId,
    scheduleProjectSave: ctx.scheduleProjectSave,
    saveProjectToServer: ctx.saveProjectToServer,
    uploadProjectFile: ctx.uploadProjectFile,
    extendTimelineDuration: ctx.extendTimelineDuration,
    colorChannelToHex: ctx.colorChannelToHex,
    serializeActiveProject: ctx.serializeActiveProject,
    serializeActiveProjectText: ctx.serializeActiveProjectText,
    restoreUploadedMedia: ctx.restoreUploadedMedia,
    openProjectById: ctx.openProjectById,
  });
}
