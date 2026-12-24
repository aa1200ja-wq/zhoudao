export const TABLES = ['projects', 'library', 'inbox', 'settings', 'portfolio', 'activity']

import { isOperationKey } from '../operationsModel.js'
export const isSyncedSetting = key => ['assistant', 'preferences'].includes(key) || isOperationKey(key)
