/**
 * Nội dung: Estimated Landed Cost Template / Template Detail
 * =======================================================================================
 *  Date                Author                  Description
 *  08 Dec 2026         Huy Pham                Init & create file. FDD LC01 v2 - copy Components của Landed Cost Allocation Method sang Template Detail, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjxpp)
 *  08 Dec 2026         Huy Pham                FDD LC05 v4 - Estimated Landed Cost Template Validation, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjypb)
 *  23 Dec 2026         Hoan Nguyen             FDD LC06 - Make Copy Estimated Landed Cost Template: beforeLoad, from mrs.Hoài(https://app.clickup.com/t/3773072/14yhnhmkbnz)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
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
		const beforeLoad = (scriptContext) => {
			commonEstLCTemp.addButtonMakeCopy(scriptContext);
			commonEstLCTemp.copyTempBeforeLoad(scriptContext);
		}

		const beforeSubmit = (scriptContext) => {
			commonEstLCTemp.setComponentBeforeSubmit(scriptContext);
			commonEstLCTemp.validateTempBeforeSubmit(scriptContext);
		}

		return {beforeLoad, beforeSubmit}

	});
