import { Dispatch } from 'redux'
import * as rootActions from '../../../store/home/actions'
import { HomeActions, MessageBarColors } from '../../../store/home/types'
import * as actions from '../../../store/scriptlinks/actions'
import { INewScriptLink, IScriptLink, ScriptLinksActions } from '../../../store/scriptlinks/types'
import { spDelay } from '../../../utilities/utilities'
import { bridge } from '../../../services/bridge'

// Helper to get extension URL (or placeholder in VS Code)
const getExtensionUrl = () => {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
        return chrome.runtime.getURL('');
    }
    return '___EXTENSION_URL_PLACEHOLDER___';
}

export async function getAllScriptLinks(dispatch: Dispatch<ScriptLinksActions | HomeActions>) {

  dispatch(rootActions.setLoading(true));

  try {
    const res: any = await bridge.executeScript('getCustomActions', [getExtensionUrl()]);
    if (res && res.success) {
        /* on success */
        const scriptLinks: IScriptLink[] = res.result.map((uca: IScriptLink) => {
          if (uca.Location === 'ClientSideExtension.ApplicationCustomizer') {
            uca.Url = uca.Title;
          } else if (uca && uca.ScriptBlock && uca.ScriptBlock.toLocaleLowerCase().indexOf('href="') > -1) {
            let url = uca.ScriptBlock.substring(uca.ScriptBlock.toLocaleLowerCase().indexOf('href="'));
            url = url.substring(url.indexOf('"') + 1);
            url = url.substring(0, url.indexOf('"'));
            uca.Url = url;
          } else {
            uca.Url = uca.ScriptSrc;
          }
          uca.ScopeName =
            uca.Scope === 2 ? 'Site Collection' : uca.Scope === 3 && uca.Location === 'ClientSideExtension.ApplicationCustomizer' ? 'Application Customizer' : 'Current Web';
          return uca;
        });
        dispatch(actions.setAllScriptLinks(scriptLinks))
        dispatch(rootActions.setLoading(false))
    } else {
        /* on error */
        dispatch(rootActions.setLoading(false))
        dispatch(rootActions.setAppMessage({
          showMessage: true,
          message: res ? res.errorMessage : 'Unknown error',
          color: MessageBarColors.danger,
        }))
    }
  } catch (error: any) {
    dispatch(rootActions.setLoading(false))
    dispatch(rootActions.setAppMessage({
        showMessage: true,
        message: error.message || error,
        color: MessageBarColors.danger,
    }))
  }
}

export async function addScriptLink(dispatch: Dispatch<ScriptLinksActions | HomeActions>, payload: INewScriptLink) {

  dispatch(rootActions.setLoading(true))
  dispatch(actions.setNewPanel(false));

  try {
    const res: any = await bridge.executeScript('createCustomAction', [payload, getExtensionUrl()]);
    if (res && res.success) {
        await spDelay(500)
        getAllScriptLinks(dispatch)
        dispatch(rootActions.setAppMessage({
          showMessage: true,
          message: 'ScriptLink added succesfully!',
          color: MessageBarColors.success,
        }))
    } else {
        dispatch(rootActions.setLoading(false))
        dispatch(rootActions.setAppMessage({
          showMessage: true,
          message: res ? res.errorMessage : 'Unknown error',
          color: MessageBarColors.danger,
        }))
    }
  } catch (error: any) {
    dispatch(rootActions.setLoading(false))
    dispatch(rootActions.setAppMessage({
        showMessage: true,
        message: error.message || error,
        color: MessageBarColors.danger,
    }))
  }
}

export async function updateScriptLink(dispatch: Dispatch<ScriptLinksActions | HomeActions>, payload: IScriptLink) {

  dispatch(actions.setConfirmEditDialog(true))
  dispatch(rootActions.setLoading(true))
  dispatch(actions.setEditPanel(false));

  try {
    const res: any = await bridge.executeScript('updateCustomAction', [payload, getExtensionUrl()]);
    if (res && res.success) {
        await spDelay(500)
        getAllScriptLinks(dispatch)
        dispatch(rootActions.setAppMessage({
          showMessage: true,
          message: 'ScriptLink updated succesfully!',
          color: MessageBarColors.success,
        }))
    } else {
        dispatch(rootActions.setLoading(false))
        dispatch(rootActions.setAppMessage({
          showMessage: true,
          message: res ? res.errorMessage : 'Unknown error',
          color: MessageBarColors.danger,
        }))
    }
  } catch (error: any) {
    dispatch(rootActions.setLoading(false))
    dispatch(rootActions.setAppMessage({
        showMessage: true,
        message: error.message || error,
        color: MessageBarColors.danger,
    }))
  }
}

export async function deleteScriptLinks(dispatch: Dispatch<ScriptLinksActions | HomeActions>, payload: IScriptLink[]) {

  dispatch(actions.setConfirmRemoveDialog(true))
  dispatch(rootActions.setLoading(true));

  try {
    const res: any = await bridge.executeScript('deleteCustomActions', [payload, getExtensionUrl()]);
    if (res && res.success) {
        await spDelay(500)
        getAllScriptLinks(dispatch)
        dispatch(rootActions.setAppMessage({
          showMessage: true,
          message: 'ScriptLinks removed succesfully!',
          color: MessageBarColors.success,
        }))
    } else {
        dispatch(rootActions.setLoading(false))
        dispatch(rootActions.setAppMessage({
          showMessage: true,
          message: res ? res.errorMessage : 'Unknown error',
          color: MessageBarColors.danger,
        }))
    }
  } catch (error: any) {
    dispatch(rootActions.setLoading(false))
    dispatch(rootActions.setAppMessage({
        showMessage: true,
        message: error.message || error,
        color: MessageBarColors.danger,
    }))
  }
}

export async function cacheScriptLinks(dispatch: Dispatch<ScriptLinksActions | HomeActions>, payload: IScriptLink[]) {

  dispatch(actions.setConfirmCacheDialog(true))
  dispatch(rootActions.setLoading(true));

  try {
    const res: any = await bridge.executeScript('updateCacheCustomAction', [payload, getExtensionUrl()]);
    if (res && res.success) {
        await spDelay(500)
        getAllScriptLinks(dispatch)
        dispatch(rootActions.setAppMessage({
          showMessage: true,
          message: 'Cache refreshed succesfully!',
          color: MessageBarColors.success,
        }))
    } else {
        dispatch(rootActions.setLoading(false))
        dispatch(rootActions.setAppMessage({
          showMessage: true,
          message: res ? res.errorMessage : 'Unknown error',
          color: MessageBarColors.danger,
        }))
    }
  } catch (error: any) {
    dispatch(rootActions.setLoading(false))
    dispatch(rootActions.setAppMessage({
        showMessage: true,
        message: error.message || error,
        color: MessageBarColors.danger,
    }))
  }
}

export async function installApp(dispatch: Dispatch<ScriptLinksActions | HomeActions>) {

  dispatch(rootActions.setLoading(true));

  // Note: bundles/sp-scriptlinks.sppkg path handling needed if in VSCode
  // For now, passing empty/placeholder or relying on getExtensionUrl()
  const pkgUrl = getExtensionUrl() ? chrome.runtime.getURL('bundles/sp-scriptlinks.sppkg') : 'bundles/sp-scriptlinks.sppkg';

  try {
    const res: any = await bridge.executeScript('addAndInstallApp', [pkgUrl, getExtensionUrl()]);
    if (res && res.success) {
        dispatch(rootActions.setAppMessage({
          showMessage: true,
          message: res.result,
          color: MessageBarColors.success,
        }))
        dispatch(rootActions.setLoading(false))
    } else {
        dispatch(rootActions.setLoading(false))
        dispatch(rootActions.setAppMessage({
          showMessage: true,
          message: res ? res.errorMessage : 'Unknown error',
          color: MessageBarColors.danger,
        }))
    }
  } catch (error: any) {
    dispatch(rootActions.setLoading(false))
    dispatch(rootActions.setAppMessage({
        showMessage: true,
        message: error.message || error,
        color: MessageBarColors.danger,
    }))
  }
}

export async function unInstallApp(dispatch: Dispatch<ScriptLinksActions | HomeActions>) {

  dispatch(rootActions.setLoading(true));

  try {
    const res: any = await bridge.executeScript('unInstallAppFromWeb', [getExtensionUrl()]);
    if (res && res.success) {
        dispatch(rootActions.setAppMessage({
          showMessage: true,
          message: res.result,
          color: MessageBarColors.success,
        }))
        dispatch(rootActions.setLoading(false))
    } else {
        dispatch(rootActions.setLoading(false))
        dispatch(rootActions.setAppMessage({
          showMessage: true,
          message: res ? res.errorMessage : 'Unknown error',
          color: MessageBarColors.danger,
        }))
    }
  } catch (error: any) {
    dispatch(rootActions.setLoading(false))
    dispatch(rootActions.setAppMessage({
        showMessage: true,
        message: error.message || error,
        color: MessageBarColors.danger,
    }))
  }
}
