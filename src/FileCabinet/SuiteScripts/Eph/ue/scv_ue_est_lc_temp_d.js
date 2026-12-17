/**
 * Nội dung: Estimated Landed Cost Template Detail
 * =======================================================================================
 *  Date                Author                  Description
 *  08 Dec 2026         Huy Pham                Init & create file. FDD LC05 v4 - Estimated Landed Cost Template Validation, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjypb)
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
		 * Deploy: Estimated Landed Cost Template Detail
		 */
		const beforeSubmit = (scriptContext) => {
			commonEstLCTemp.setComponentValidateDetailBeforeSubmit(scriptContext);
		}

		return {beforeSubmit}

	});
