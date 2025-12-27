import { getCustomActions } from '../pages/scriptlinks/chrome/getscriptlinks';
import { createCustomAction } from '../pages/scriptlinks/chrome/createscriptlink';
import { updateCustomAction } from '../pages/scriptlinks/chrome/updatescriptlink';
import { deleteCustomActions } from '../pages/scriptlinks/chrome/deletescriptlinks';
import { updateCacheCustomAction } from '../pages/scriptlinks/chrome/updatescriptlinkcache';
import { addAndInstallApp } from '../pages/scriptlinks/chrome/addandinstallapp';
import { unInstallAppFromWeb } from '../pages/scriptlinks/chrome/uninstallappfromweb';

export const FUNCTION_REGISTRY: { [key: string]: Function } = {
  getCustomActions,
  createCustomAction,
  updateCustomAction,
  deleteCustomActions,
  updateCacheCustomAction,
  addAndInstallApp,
  unInstallAppFromWeb
};
