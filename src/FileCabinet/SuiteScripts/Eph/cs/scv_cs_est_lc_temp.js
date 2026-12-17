/**
 * Nội dung: Estimated Landed Cost Template / Template Detail
 * =======================================================================================
 *  Date                Author                  Description
 *  08 Dec 2026         Huy Pham                Init & create file. FDD LC01 v2 - copy Components của Landed Cost Allocation Method sang Template Detail, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjxpp)
 *  08 Dec 2026         Huy Pham                FDD LC05 v4 - Estimated Landed Cost Template Validation, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjypb)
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
		 * Deploy: Estimated Landed Cost Template (sublist Detail)
		 */
		const pageInit = (scriptContext) => {
			commonEstLCTemp.disableSublistDetailFieldByCalType(scriptContext);
		}

		const lineInit = (scriptContext) => {
			commonEstLCTemp.disableSublistDetailFieldByCalType(scriptContext);
		}

		const fieldChanged = (scriptContext) => {
			commonEstLCTemp.setComponentByMethodChanged(scriptContext);
			commonEstLCTemp.clearSublistDetailAmtRateByCalType(scriptContext);
		}

		const validateLine = (scriptContext) => {
			return commonEstLCTemp.validateSublistDetailLineR1R2(scriptContext);
		}

		const saveRecord = (scriptContext) => {
			return commonEstLCTemp.validateTempBeforeSave(scriptContext);
		}

		return {pageInit, lineInit, fieldChanged, validateLine, saveRecord};

	});
