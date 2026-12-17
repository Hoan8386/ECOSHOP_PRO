/**
 * Nội dung: Estimated Landed Cost Template Detail
 * =======================================================================================
 *  Date                Author                  Description
 *  08 Dec 2026         Huy Pham                Init & create file. FDD LC05 v4 - Estimated Landed Cost Template Validation, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjypb)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */
define([
	'../common/scv_common_est_lc_temp.js',
],
	(
		commonEstLCTemp,
	) => {
		/**
		 * Deploy: Estimated Landed Cost Template Detail
		 */
		const pageInit = (scriptContext) => {
			commonEstLCTemp.disableDetailFieldByCalType(scriptContext);
		}

		const fieldChanged = (scriptContext) => {
			commonEstLCTemp.setDetailFieldByMethodCalType(scriptContext);
		}

		const saveRecord = (scriptContext) => {
			return commonEstLCTemp.validateDetailBeforeSave(scriptContext);
		}

		return {pageInit, fieldChanged, saveRecord};

	});
